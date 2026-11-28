# Foco — app

Visão de vida, metas anuais, ciclos de 12 semanas, projetos, tarefas, blocos de tempo, hábitos e revisão semanal.
Abre no celular e no computador pelo navegador, com os mesmos dados nos dois.

Mesmo jeito do PlanetaZen: **React** (tela) + **FastAPI** (servidor) + **PostgreSQL** (banco), hospedado na **Railway**.

## Publicar na Railway (uma vez só)

1. Em [railway.app](https://railway.app), abra **New Project → Deploy from GitHub repo** e escolha `minha-rotina`.
2. No serviço criado, vá em **Settings**:
   - **Root Directory**: `foco`
   - **Branch**: a branch onde o Foco está (ou `main`, depois de juntar)
3. No projeto, clique em **+ New → Database → PostgreSQL**. Depois, no serviço do Foco, em **Variables**, adicione
   `DATABASE_URL` apontando para o banco (botão “Add Reference” → `DATABASE_URL` do PostgreSQL).
4. Ainda em **Variables**, crie:
   - `FOCO_SENHA` — a senha que você vai usar para entrar
   - `SECRET_KEY` — qualquer texto longo e aleatório
5. Em **Settings → Networking**, clique em **Generate Domain**. Esse é o endereço do seu Foco.
6. Abra o endereço no computador e no celular. No iPhone: Safari → Compartilhar → **Adicionar à Tela de Início**.

> Sem o PostgreSQL, a Railway apaga os dados a cada atualização. Com ele, nada se perde.
> Fotos enviadas também ficam guardadas no banco.

## Cópia de segurança

No app: **Ajustes e backup → Baixar cópia**. O arquivo traz tudo, inclusive as fotos, e pode ser restaurado ali mesmo.

## Rodar no computador (desenvolvimento)

```bash
cd foco
pip install -r requirements.txt
cp .env.example .env          # preencha FOCO_SENHA
uvicorn backend.main:app --reload --port 8000

cd frontend
npm install
npm run dev                   # abre em http://localhost:5173
```

## Como os dados são guardados

Uma tabela `registros` (tipo + conteúdo em JSON) guarda visão, metas, projetos, tarefas, blocos, hábitos,
revisões, ciclos e marcos; a tabela `fotos` guarda as imagens enviadas. Assim o app pode ganhar campos novos
sem migrações de banco. O app recarrega os dados sempre que volta a ficar visível, então o que foi feito
no celular aparece no computador e vice-versa.

Fotos de exemplo: [Unsplash](https://unsplash.com) (licença Unsplash).
