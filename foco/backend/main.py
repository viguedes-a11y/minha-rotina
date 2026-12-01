"""Foco — servidor.

Guarda tudo em um banco (SQLite no computador, PostgreSQL na Railway) e serve o
app (React) já compilado. Os dados ficam em uma tabela genérica de registros
(tipo + JSON), o que permite evoluir o app sem migrações de banco a cada mudança.
"""
import base64
import hashlib
import hmac
import json
import os
import time
import uuid
from datetime import datetime, timezone
from pathlib import Path

from dotenv import load_dotenv
from fastapi import Depends, FastAPI, File, HTTPException, Request, UploadFile
from fastapi.responses import FileResponse, JSONResponse, Response
from sqlalchemy import Column, DateTime, LargeBinary, String, Text, create_engine, select
from sqlalchemy.orm import Session, declarative_base, sessionmaker

from .seed import dados_iniciais
from . import push

load_dotenv()

# ---------------------------------------------------------------- banco
DATABASE_URL = os.getenv("DATABASE_URL", "sqlite:///./foco.db")
for prefixo in ("postgres://", "postgresql://"):
    if DATABASE_URL.startswith(prefixo):
        DATABASE_URL = "postgresql+psycopg2://" + DATABASE_URL[len(prefixo):]
        break
connect_args = {"check_same_thread": False} if DATABASE_URL.startswith("sqlite") else {}
engine = create_engine(DATABASE_URL, connect_args=connect_args, pool_pre_ping=True)
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)
Base = declarative_base()


def agora():
    return datetime.now(timezone.utc)


class Registro(Base):
    __tablename__ = "registros"
    id = Column(String(80), primary_key=True)
    tipo = Column(String(32), index=True, nullable=False)
    dados = Column(Text, nullable=False)
    criado = Column(DateTime(timezone=True), default=agora)
    atualizado = Column(DateTime(timezone=True), default=agora, onupdate=agora)


class Foto(Base):
    __tablename__ = "fotos"
    id = Column(String(80), primary_key=True)
    mime = Column(String(64), nullable=False)
    dados = Column(LargeBinary, nullable=False)
    criado = Column(DateTime(timezone=True), default=agora)


Base.metadata.create_all(bind=engine)

TIPOS = {
    "visao", "meta", "projeto", "tarefa", "bloco", "modelo_dia", "habito",
    "registro_habito", "revisao", "ciclo", "marco", "config", "padrao", "semana", "pausa", "pausa_dia", "receita", "compra", "sessao", "recado", "lista", "diario", "insight", "levar", "cardapio", "compromisso",
}
MAX_FOTO = 8 * 1024 * 1024


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def semear():
    """Na primeira vez, cria a visão de rascunho, os projetos atuais e o modelo de dia."""
    with SessionLocal() as db:
        if db.execute(select(Registro.id).limit(1)).first():
            return
        for tipo, rid, dados in dados_iniciais():
            db.add(Registro(id=rid, tipo=tipo, dados=json.dumps(dados, ensure_ascii=False)))
        db.commit()


semear()


# Ajustes de dados que rodam uma única vez (marcados em registros do tipo "config").
CORES_ANTIGAS = ["#9ea58b", "#c9a68a", "#c7a29c", "#ada0ab", "#c4b08a", "#8fa3ad", "#8a8a5c", "#9b7f8e", "#c2a25a", "#8fb3a5", "#b98b62", "#7f8f9e"]
CORES = ["#7fa36b", "#d08159", "#5f8fb4", "#a07cc0", "#d4a637", "#cf6f86", "#4fa29a", "#8a9a3d", "#8c5a7c", "#b5773f", "#64748b", "#e08e6d"]


def cores_projetos(db):
    """Dá uma cor diferente a cada projeto que ainda não tem cor."""
    marca = "migracao-cores-projetos"
    if db.get(Registro, marca):
        return
    projetos = [r for r in db.execute(select(Registro).where(Registro.tipo == "projeto")).scalars()]
    dados = [(r, json.loads(r.dados)) for r in projetos]
    usadas = {d.get("cor") for _, d in dados if d.get("cor")}
    livres = [c for c in CORES if c not in usadas] or CORES
    i = 0
    for r, d in sorted(dados, key=lambda x: x[1].get("ordem", 0)):
        if not d.get("cor"):
            d["cor"] = livres[i % len(livres)]
            i += 1
            r.dados = json.dumps(d, ensure_ascii=False)
    db.add(Registro(id=marca, tipo="config", dados=json.dumps({"feita": agora().isoformat()})))
    db.commit()


MIGRACOES = [
    ("ciclo-dezembro-2026", [
        ("ciclo", "c2026-dez", {"nome": "Ciclo de dezembro", "inicio": "2026-11-28", "fim": "2027-01-03",
                                "metas": [], "foto": "/fotos/valencia.jpg", "resultado": ""}),
    ]),
]


def padrao_inicial(db):
    """Transforma o antigo modelo “Dia de trabalho” no padrão “Rotina normal” (seg a sex)."""
    if db.execute(select(Registro.id).where(Registro.tipo == "padrao").limit(1)).first():
        return []
    modelo = db.get(Registro, "dia-trabalho")
    blocos = json.loads(modelo.dados).get("blocos", []) if modelo else []
    dias = {str(d): (blocos if d in (1, 2, 3, 4, 5) else []) for d in range(7)}
    return [("padrao", "rotina-normal", {"nome": "Rotina normal", "principal": True, "dias": dias})]


def cores_mais_vivas(db):
    """Troca as cores da primeira paleta (muito parecidas) pelas equivalentes mais distintas."""
    marca = "migracao-cores-vivas"
    if db.get(Registro, marca):
        return
    troca = dict(zip(CORES_ANTIGAS, CORES))
    for r in db.execute(select(Registro).where(Registro.tipo == "projeto")).scalars():
        d = json.loads(r.dados)
        if d.get("cor") in troca:
            d["cor"] = troca[d["cor"]]
            r.dados = json.dumps(d, ensure_ascii=False)
    db.add(Registro(id=marca, tipo="config", dados=json.dumps({"feita": agora().isoformat()})))
    db.commit()


def sessoes_iniciais(db):
    """Transforma o tempo já somado nas tarefas (modo foco) em registros de horas."""
    marca = "migracao-sessoes"
    if db.get(Registro, marca):
        return
    hoje_iso = agora().date().isoformat()
    for r in db.execute(select(Registro).where(Registro.tipo == "tarefa")).scalars():
        d = json.loads(r.dados)
        if (d.get("tempoGasto") or 0) > 0:
            db.add(Registro(id="s-" + r.id, tipo="sessao", dados=json.dumps({
                "projetoId": d.get("projetoId") or "", "tarefaId": r.id, "data": (d.get("feitaEm") or "")[:10] or hoje_iso,
                "min": d["tempoGasto"], "origem": "foco", "nota": ""}, ensure_ascii=False)))
    db.add(Registro(id=marca, tipo="config", dados=json.dumps({"feita": agora().isoformat()})))
    db.commit()


def horas_dos_pomodoros_marcados(db):
    """Pomodoros marcados como feitos à mão (sem o timer) passam a contar 30 min nas tarefas deles.
    Não mexe em pomodoros cuja tarefa já tem horas registradas naquele dia (o timer já contou)."""
    marca = "migracao-horas-pomodoros"
    if db.get(Registro, marca):
        return
    sess = [json.loads(r.dados) for r in db.execute(select(Registro).where(Registro.tipo == "sessao")).scalars()]
    ja_dia = {(x.get("tarefaId"), x.get("data")) for x in sess}
    refs = {x.get("pomoRef") for x in sess if x.get("pomoRef")}
    tarefas = {r.id: r for r in db.execute(select(Registro).where(Registro.tipo == "tarefa")).scalars()}
    for r in db.execute(select(Registro).where(Registro.tipo == "bloco")).scalars().all():
        b = json.loads(r.dados)
        for i, pm in (b.get("pomos") or {}).items():
            if not isinstance(pm, dict) or not pm.get("feito"):
                continue
            ref = f"{r.id}:{i}"
            ids = [x for x in [pm.get("tarefaId"), *(pm.get("outras") or [])] if x and x in tarefas]
            if not ids or ref in refs or any((t, b.get("data")) in ja_dia for t in ids):
                continue
            cada = round(30 / len(ids))
            for tid in ids:
                t = json.loads(tarefas[tid].dados)
                db.add(Registro(id=str(uuid.uuid4()), tipo="sessao", dados=json.dumps({
                    "projetoId": t.get("projetoId") or "", "tarefaId": tid, "data": b.get("data"), "min": cada,
                    "origem": "pomodoro", "pomoRef": ref, "nota": "", "criadoEm": agora().isoformat()}, ensure_ascii=False)))
                t["tempoGasto"] = (t.get("tempoGasto") or 0) + cada
                tarefas[tid].dados = json.dumps(t, ensure_ascii=False)
    db.add(Registro(id=marca, tipo="config", dados=json.dumps({"feita": agora().isoformat()})))
    db.commit()


def tarefas_com_pomodoros_feitos(db):
    """Tarefas em que todos os pomodoros (no dia delas) já foram marcados como feitos ficam concluídas."""
    marca = "migracao-tarefas-pomodoros-feitos"
    if db.get(Registro, marca):
        return
    total, feitos = {}, {}
    for r in db.execute(select(Registro).where(Registro.tipo == "bloco")).scalars():
        b = json.loads(r.dados)
        for v in (b.get("pomos") or {}).values():
            if not isinstance(v, dict):
                continue
            for tid in [v.get("tarefaId"), *(v.get("outras") or [])]:
                if tid:
                    total[tid] = total.get(tid, 0) + 1
                    if v.get("feito"):
                        feitos[tid] = feitos.get(tid, 0) + 1
    for tid, n in total.items():
        if feitos.get(tid, 0) == n:
            r = db.get(Registro, tid)
            if r and r.tipo == "tarefa":
                t = json.loads(r.dados)
                if not t.get("feita") and not t.get("recorrencia"):
                    t.update({"feita": True, "feitaEm": agora().isoformat(), "feitaPor": "pomodoro"})
                    r.dados = json.dumps(t, ensure_ascii=False)
    db.add(Registro(id=marca, tipo="config", dados=json.dumps({"feita": agora().isoformat()})))
    db.commit()


def subprojetos_cor_do_pai(db):
    """Subprojetos passam a usar a cor do projeto principal."""
    marca = "migracao-cor-subprojetos"
    if db.get(Registro, marca):
        return
    regs = {r.id: r for r in db.execute(select(Registro).where(Registro.tipo == "projeto")).scalars()}
    dados = {k: json.loads(r.dados) for k, r in regs.items()}

    def raiz(pid):
        vistos = set()
        while dados.get(pid, {}).get("paiId") and pid not in vistos and dados[pid]["paiId"] in dados:
            vistos.add(pid)
            pid = dados[pid]["paiId"]
        return pid

    for k, d in dados.items():
        if d.get("paiId"):
            cor = dados[raiz(k)].get("cor") or ""
            if cor and d.get("cor") != cor:
                d["cor"] = cor
                regs[k].dados = json.dumps(d, ensure_ascii=False)
    db.add(Registro(id=marca, tipo="config", dados=json.dumps({"feita": agora().isoformat()})))
    db.commit()


def financeiro_renomeado(db):
    """“Independência financeira” passa a se chamar “Financeiro” e ganha a lista de contas."""
    marca = "migracao-financeiro"
    if db.get(Registro, marca):
        return
    for r in db.execute(select(Registro).where(Registro.tipo == "projeto")).scalars():
        d = json.loads(r.dados)
        if (d.get("nome") or "").strip().lower() == "independência financeira":
            d["nome"] = "Financeiro"
            d["contas"] = True
            r.dados = json.dumps(d, ensure_ascii=False)
    db.add(Registro(id=marca, tipo="config", dados=json.dumps({"feita": agora().isoformat()})))
    db.commit()


def migrar():
    with SessionLocal() as db:
        financeiro_renomeado(db)
        cores_projetos(db)
        sessoes_iniciais(db)
        cores_mais_vivas(db)
        subprojetos_cor_do_pai(db)
        horas_dos_pomodoros_marcados(db)
        tarefas_com_pomodoros_feitos(db)
        for tipo, rid, dados in padrao_inicial(db):
            db.add(Registro(id=rid, tipo=tipo, dados=json.dumps(dados, ensure_ascii=False)))
        db.commit()
        for nome, itens in MIGRACOES:
            marca = "migracao-" + nome
            if db.get(Registro, marca):
                continue
            for tipo, rid, dados in itens:
                if not db.get(Registro, rid):
                    db.add(Registro(id=rid, tipo=tipo, dados=json.dumps(dados, ensure_ascii=False)))
            db.add(Registro(id=marca, tipo="config", dados=json.dumps({"feita": agora().isoformat()})))
            db.commit()


migrar()

# ---------------------------------------------------------------- acesso
SENHA = os.getenv("FOCO_SENHA", "")
SEGREDO = (os.getenv("SECRET_KEY") or hashlib.sha256(("foco:" + SENHA).encode()).hexdigest()).encode()
VALIDADE = 60 * 60 * 24 * 365  # um ano: não precisa entrar de novo toda hora


def gerar_token() -> str:
    exp = str(int(time.time()) + VALIDADE)
    assinatura = hmac.new(SEGREDO, exp.encode(), hashlib.sha256).hexdigest()
    return base64.urlsafe_b64encode(f"{exp}.{assinatura}".encode()).decode()


def token_valido(token: str) -> bool:
    try:
        exp, assinatura = base64.urlsafe_b64decode(token.encode()).decode().split(".", 1)
    except Exception:
        return False
    esperado = hmac.new(SEGREDO, exp.encode(), hashlib.sha256).hexdigest()
    return hmac.compare_digest(esperado, assinatura) and int(exp) > time.time()


def exige_login(request: Request):
    auth = request.headers.get("authorization", "")
    token = auth[7:] if auth.lower().startswith("bearer ") else request.query_params.get("t", "")
    if not token or not token_valido(token):
        raise HTTPException(status_code=401, detail="Entre com sua senha.")


app = FastAPI(title="Foco")


@app.get("/api/saude")
def saude():
    return {"ok": True, "senha_configurada": bool(SENHA)}


@app.post("/api/login")
async def login(request: Request):
    corpo = await request.json()
    if not SENHA:
        raise HTTPException(status_code=500, detail="Defina a variável FOCO_SENHA no servidor.")
    if not hmac.compare_digest(str(corpo.get("senha", "")), SENHA):
        time.sleep(0.8)
        raise HTTPException(status_code=401, detail="Senha incorreta.")
    return {"token": gerar_token()}


# ---------------------------------------------------------------- registros
def para_json(r: Registro) -> dict:
    d = json.loads(r.dados)
    d["id"] = r.id
    d["_atualizado"] = r.atualizado.isoformat() if r.atualizado else None
    return d


def limpa(dados: dict) -> dict:
    return {k: v for k, v in dados.items() if k not in ("id", "_atualizado")}


def confere_tipo(tipo: str):
    if tipo not in TIPOS:
        raise HTTPException(status_code=404, detail="Tipo desconhecido.")


@app.get("/api/tudo", dependencies=[Depends(exige_login)])
def tudo(db: Session = Depends(get_db)):
    saida = {t: [] for t in TIPOS}
    for r in db.execute(select(Registro)).scalars():
        if r.tipo in OCULTOS:
            continue
        saida.setdefault(r.tipo, []).append(para_json(r))
    return saida


@app.post("/api/r/{tipo}", dependencies=[Depends(exige_login)])
async def criar(tipo: str, request: Request, db: Session = Depends(get_db)):
    confere_tipo(tipo)
    corpo = await request.json()
    rid = str(corpo.get("id") or uuid.uuid4())
    existente = db.get(Registro, rid)
    if existente:
        existente.tipo = tipo
        existente.dados = json.dumps(limpa(corpo), ensure_ascii=False)
        r = existente
    else:
        r = Registro(id=rid, tipo=tipo, dados=json.dumps(limpa(corpo), ensure_ascii=False))
        db.add(r)
    db.commit()
    db.refresh(r)
    return para_json(r)


@app.patch("/api/r/{tipo}/{rid}", dependencies=[Depends(exige_login)])
async def mudar(tipo: str, rid: str, request: Request, db: Session = Depends(get_db)):
    confere_tipo(tipo)
    corpo = await request.json()
    r = db.get(Registro, rid)
    if not r:
        r = Registro(id=rid, tipo=tipo, dados="{}")
        db.add(r)
    atual = json.loads(r.dados)
    atual.update(limpa(corpo))
    r.dados = json.dumps(atual, ensure_ascii=False)
    r.atualizado = agora()
    db.commit()
    db.refresh(r)
    return para_json(r)


@app.delete("/api/r/{tipo}/{rid}", dependencies=[Depends(exige_login)])
def remover(tipo: str, rid: str, db: Session = Depends(get_db)):
    confere_tipo(tipo)
    r = db.get(Registro, rid)
    if r:
        db.delete(r)
        db.commit()
    return {"ok": True}


@app.post("/api/lote", dependencies=[Depends(exige_login)])
async def lote(request: Request, db: Session = Depends(get_db)):
    """Várias mudanças de uma vez (ex.: reordenar projetos)."""
    ops = await request.json()
    if not isinstance(ops, list) or len(ops) > 500:
        raise HTTPException(status_code=400, detail="Lote inválido.")
    for op in ops:
        tipo, rid, acao = op.get("tipo"), str(op.get("id", "")), op.get("op")
        confere_tipo(tipo)
        r = db.get(Registro, rid)
        if acao == "remover":
            if r:
                db.delete(r)
            continue
        dados = limpa(op.get("dados") or {})
        if not r:
            r = Registro(id=rid or str(uuid.uuid4()), tipo=tipo, dados="{}")
            db.add(r)
        atual = json.loads(r.dados) if acao == "mudar" else {}
        atual.update(dados)
        r.dados = json.dumps(atual, ensure_ascii=False)
        r.atualizado = agora()
    db.commit()
    return {"ok": True}


# ---------------------------------------------------------------- fotos
@app.post("/api/fotos", dependencies=[Depends(exige_login)])
async def enviar_foto(arquivo: UploadFile = File(...), db: Session = Depends(get_db)):
    mime = arquivo.content_type or ""
    if not mime.startswith("image/"):
        raise HTTPException(status_code=400, detail="Envie uma imagem.")
    conteudo = await arquivo.read()
    if len(conteudo) > MAX_FOTO:
        raise HTTPException(status_code=413, detail="Imagem grande demais (máximo 8 MB).")
    fid = uuid.uuid4().hex
    db.add(Foto(id=fid, mime=mime, dados=conteudo))
    db.commit()
    return {"id": fid, "url": f"/api/fotos/{fid}"}


@app.get("/api/fotos/{fid}", dependencies=[Depends(exige_login)])
def ver_foto(fid: str, db: Session = Depends(get_db)):
    f = db.get(Foto, fid)
    if not f:
        raise HTTPException(status_code=404, detail="Foto não encontrada.")
    return Response(content=f.dados, media_type=f.mime, headers={"Cache-Control": "private, max-age=31536000, immutable"})


# ---------------------------------------------------------------- cópia de segurança
@app.get("/api/exportar", dependencies=[Depends(exige_login)])
def exportar(db: Session = Depends(get_db)):
    registros = [{"id": r.id, "tipo": r.tipo, "dados": json.loads(r.dados)} for r in db.execute(select(Registro)).scalars() if r.tipo not in OCULTOS]
    fotos = [{"id": f.id, "mime": f.mime, "base64": base64.b64encode(f.dados).decode()} for f in db.execute(select(Foto)).scalars()]
    corpo = json.dumps({"app": "foco", "versao": 1, "exportado": agora().isoformat(), "registros": registros, "fotos": fotos}, ensure_ascii=False)
    nome = f"foco-backup-{agora().strftime('%Y-%m-%d')}.json"
    return Response(content=corpo, media_type="application/json", headers={"Content-Disposition": f'attachment; filename="{nome}"'})


@app.post("/api/importar", dependencies=[Depends(exige_login)])
async def importar(request: Request, db: Session = Depends(get_db)):
    """Restaura uma cópia de segurança. Substitui todos os dados atuais."""
    corpo = await request.json()
    if corpo.get("app") != "foco" or not isinstance(corpo.get("registros"), list):
        raise HTTPException(status_code=400, detail="Este arquivo não é uma cópia de segurança do Foco.")
    db.query(Registro).filter(Registro.tipo.notin_(OCULTOS)).delete(synchronize_session=False)
    for r in corpo["registros"]:
        if r.get("tipo") in TIPOS:
            db.add(Registro(id=str(r["id"]), tipo=r["tipo"], dados=json.dumps(r.get("dados") or {}, ensure_ascii=False)))
    for f in corpo.get("fotos") or []:
        if not db.get(Foto, f["id"]):
            db.add(Foto(id=f["id"], mime=f.get("mime", "image/jpeg"), dados=base64.b64decode(f["base64"])))
    db.commit()
    return {"ok": True, "registros": len(corpo["registros"])}


# ---------------------------------------------------------------- avisos (Web Push)
# Registros internos que não aparecem em /api/tudo nem na cópia de segurança.
OCULTOS = {"segredo", "push", "push_agenda"}


def _chaves_vapid(db: Session) -> dict:
    r = db.get(Registro, "vapid")
    if r:
        return json.loads(r.dados)
    k = push.novas_chaves()
    db.add(Registro(id="vapid", tipo="segredo", dados=json.dumps(k)))
    db.commit()
    return k


@app.get("/api/push/chave", dependencies=[Depends(exige_login)])
def push_chave(db: Session = Depends(get_db)):
    return {"chave": _chaves_vapid(db)["publico"]}


@app.post("/api/push/assinar", dependencies=[Depends(exige_login)])
async def push_assinar(request: Request, db: Session = Depends(get_db)):
    corpo = await request.json()
    sub = corpo.get("assinatura") or {}
    if not sub.get("endpoint") or not (sub.get("keys") or {}).get("p256dh"):
        raise HTTPException(status_code=400, detail="Assinatura inválida.")
    rid = "push-" + hashlib.sha256(sub["endpoint"].encode()).hexdigest()[:24]
    origem = f"{request.headers.get('x-forwarded-proto', request.url.scheme)}://{request.headers.get('host', request.url.netloc)}"
    dados = json.dumps({"assinatura": sub, "origem": origem, "criadoEm": agora().isoformat()})
    r = db.get(Registro, rid)
    if r:
        r.dados = dados
    else:
        db.add(Registro(id=rid, tipo="push", dados=dados))
    db.commit()
    _chaves_vapid(db)
    return {"ok": True}


@app.post("/api/push/agendar", dependencies=[Depends(exige_login)])
async def push_agendar(request: Request, db: Session = Depends(get_db)):
    corpo = await request.json()
    rid = "agenda-" + str(corpo.get("id") or "timer")[:40]
    dados = json.dumps({"quando": int(corpo.get("quando") or 0), "titulo": str(corpo.get("titulo") or "Foco")[:120], "texto": str(corpo.get("texto") or "")[:300]}, ensure_ascii=False)
    r = db.get(Registro, rid)
    if r:
        r.dados = dados
    else:
        db.add(Registro(id=rid, tipo="push_agenda", dados=dados))
    db.commit()
    return {"ok": True}


@app.delete("/api/push/agendar/{aid}", dependencies=[Depends(exige_login)])
def push_cancelar(aid: str, db: Session = Depends(get_db)):
    r = db.get(Registro, "agenda-" + aid[:40])
    if r:
        db.delete(r)
        db.commit()
    return {"ok": True}


def _enviar_a_todos(db: Session, dados: dict) -> int:
    chaves = _chaves_vapid(db)
    enviados = 0
    for r in db.execute(select(Registro).where(Registro.tipo == "push")).scalars().all():
        d = json.loads(r.dados)
        st = push.enviar(d["assinatura"], dados, chaves, d.get("origem") or "https://foco.app")
        if st in (404, 410):
            db.delete(r)  # aparelho desinstalou ou desativou os avisos
        elif 200 <= st < 300:
            enviados += 1
    db.commit()
    return enviados


@app.post("/api/push/teste", dependencies=[Depends(exige_login)])
def push_teste(db: Session = Depends(get_db)):
    n = _enviar_a_todos(db, {"titulo": "Foco", "texto": "Avisos ligados ✓"})
    return {"enviados": n}


def _despachar():
    """Envia os avisos agendados que já venceram."""
    agora_ms = int(time.time() * 1000)
    with SessionLocal() as db:
        vencidos = [r for r in db.execute(select(Registro).where(Registro.tipo == "push_agenda")).scalars().all() if json.loads(r.dados).get("quando", 0) <= agora_ms]
        for r in vencidos:
            d = json.loads(r.dados)
            db.delete(r)
            db.commit()
            _enviar_a_todos(db, {"titulo": d.get("titulo") or "Foco", "texto": d.get("texto") or ""})


@app.on_event("startup")
async def _laco_avisos():
    import asyncio

    async def laco():
        while True:
            try:
                await asyncio.get_running_loop().run_in_executor(None, _despachar)
            except Exception as e:  # nunca derruba o servidor por causa de um aviso
                print("aviso falhou:", e)
            await asyncio.sleep(5)

    asyncio.get_running_loop().create_task(laco())


# ---------------------------------------------------------------- app compilado
STATIC = Path(__file__).parent / "static"


@app.get("/{caminho:path}")
def app_web(caminho: str):
    if caminho.startswith("api/"):
        raise HTTPException(status_code=404)
    alvo = (STATIC / caminho).resolve()
    if caminho and alvo.is_file() and STATIC.resolve() in alvo.parents:
        cache = "public, max-age=31536000, immutable" if caminho.startswith("assets/") else "no-cache"
        return FileResponse(alvo, headers={"Cache-Control": cache})
    indice = STATIC / "index.html"
    if indice.is_file():
        return FileResponse(indice, headers={"Cache-Control": "no-cache"})
    return JSONResponse({"detail": "App ainda não compilado. Rode o build do frontend."}, status_code=503)
