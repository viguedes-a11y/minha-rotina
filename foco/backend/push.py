"""Notificações (Web Push) para avisar o fim do timer mesmo com o celular bloqueado.

Implementa o necessário do padrão Web Push sem bibliotecas extras:
- VAPID (RFC 8292): um JWT assinado com ES256 identifica este servidor;
- criptografia da mensagem (RFC 8291, “aes128gcm”).
Só usa a biblioteca `cryptography` e a biblioteca padrão.
"""
import base64
import json
import os
import struct
import time
import urllib.error
import urllib.request
from urllib.parse import urlparse

from cryptography.hazmat.primitives import hashes, hmac, serialization
from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.asymmetric.utils import decode_dss_signature
from cryptography.hazmat.primitives.ciphers.aead import AESGCM


def b64u(b: bytes) -> str:
    return base64.urlsafe_b64encode(b).rstrip(b"=").decode()


def de_b64u(s: str) -> bytes:
    return base64.urlsafe_b64decode(s + "=" * (-len(s) % 4))


def _ponto(chave_publica) -> bytes:
    return chave_publica.public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)


def novas_chaves() -> dict:
    """Par de chaves VAPID: privada em PEM (fica só no banco) e pública em base64url (vai para o navegador)."""
    priv = ec.generate_private_key(ec.SECP256R1())
    pem = priv.private_bytes(serialization.Encoding.PEM, serialization.PrivateFormat.PKCS8, serialization.NoEncryption()).decode()
    return {"privado": pem, "publico": b64u(_ponto(priv.public_key()))}


def _hmac(chave: bytes, dados: bytes) -> bytes:
    h = hmac.HMAC(chave, hashes.SHA256())
    h.update(dados)
    return h.finalize()


def _hkdf_expand(prk: bytes, info: bytes, tamanho: int) -> bytes:
    return _hmac(prk, info + b"\x01")[:tamanho]


def cifrar(mensagem: bytes, p256dh: str, auth: str, _priv=None, _sal=None) -> bytes:
    """Corpo cifrado no formato aes128gcm (RFC 8291 + RFC 8188), um único registro."""
    ua_pub_bytes = de_b64u(p256dh)
    ua_pub = ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), ua_pub_bytes)
    auth_secret = de_b64u(auth)
    as_priv = _priv or ec.generate_private_key(ec.SECP256R1())
    as_pub_bytes = _ponto(as_priv.public_key())
    segredo = as_priv.exchange(ec.ECDH(), ua_pub)
    prk_key = _hmac(auth_secret, segredo)
    ikm = _hkdf_expand(prk_key, b"WebPush: info\x00" + ua_pub_bytes + as_pub_bytes, 32)
    sal = _sal or os.urandom(16)
    prk = _hmac(sal, ikm)
    cek = _hkdf_expand(prk, b"Content-Encoding: aes128gcm\x00", 16)
    nonce = _hkdf_expand(prk, b"Content-Encoding: nonce\x00", 12)
    cifrado = AESGCM(cek).encrypt(nonce, mensagem + b"\x02", None)
    cabecalho = sal + struct.pack("!L", 4096) + bytes([len(as_pub_bytes)]) + as_pub_bytes
    return cabecalho + cifrado


def jwt_vapid(endpoint: str, chave_pem: str, contato: str) -> str:
    u = urlparse(endpoint)
    cab = b64u(json.dumps({"typ": "JWT", "alg": "ES256"}, separators=(",", ":")).encode())
    corpo = b64u(json.dumps({"aud": f"{u.scheme}://{u.netloc}", "exp": int(time.time()) + 12 * 3600, "sub": contato}, separators=(",", ":")).encode())
    priv = serialization.load_pem_private_key(chave_pem.encode(), password=None)
    der = priv.sign(f"{cab}.{corpo}".encode(), ec.ECDSA(hashes.SHA256()))
    r, s = decode_dss_signature(der)
    return f"{cab}.{corpo}.{b64u(r.to_bytes(32, 'big') + s.to_bytes(32, 'big'))}"


def enviar(assinatura: dict, dados: dict, chaves: dict, contato: str) -> int:
    """Envia uma notificação. Devolve o status HTTP (201 = ok; 404/410 = assinatura expirada)."""
    endpoint = assinatura["endpoint"]
    k = assinatura.get("keys") or {}
    corpo = cifrar(json.dumps(dados, ensure_ascii=False).encode(), k["p256dh"], k["auth"])
    req = urllib.request.Request(endpoint, data=corpo, method="POST", headers={
        "Content-Encoding": "aes128gcm",
        "Content-Type": "application/octet-stream",
        "TTL": "600",
        "Urgency": "high",
        "Authorization": f"vapid t={jwt_vapid(endpoint, chaves['privado'], contato)}, k={chaves['publico']}",
    })
    try:
        with urllib.request.urlopen(req, timeout=15) as r:
            return r.status
    except urllib.error.HTTPError as e:
        return e.code
    except Exception:  # rede fora do ar etc.
        return 0
