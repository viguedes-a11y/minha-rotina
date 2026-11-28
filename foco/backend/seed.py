"""Dados da primeira vez que o Foco abre.

Só o que a usuária contou: os projetos atuais e uma visão de rascunho para ela
reescrever. Nenhuma tarefa inventada.
"""


def F(nome):
    return f"/fotos/{nome}.jpg"


def dados_iniciais():
    itens = []

    itens.append(("visao", "principal", {
        "ano": 2031,
        "rascunho": True,
        "frase": "Escolho com calma e levo até o fim o que começo.",
        "heroFoto": F("mar"),
        "texto": (
            "Em 2031 eu moro em Valência, perto do mar, numa casa leve e cheia de luz.\n"
            "Vivo do meu próprio trabalho com o PlanetaZen e a Pausa e Escolha, com liberdade para decidir meus horários.\n"
            "Tenho uma reserva que me dá tranquilidade, falo espanhol com fluência e cuido do corpo todos os dias."
        ),
        "areas": {
            "vida": {"texto": "Morar em Valência, perto do mar, numa casa leve e luminosa.", "foto": F("casa")},
            "trab": {"texto": "PlanetaZen e Pausa e Escolha sustentando meu trabalho, com liberdade de horário.", "foto": F("escrita")},
            "fin": {"texto": "Viver da renda dos meus negócios, com reserva e investimentos que me dão tranquilidade.", "foto": F("arvore")},
            "cresc": {"texto": "Falar espanhol com fluência e seguir aprendendo todos os anos.", "foto": F("diario")},
            "saude": {"texto": "Um corpo forte e descansado, com movimento e pausas todos os dias.", "foto": F("meditacao")},
        },
    }))

    projetos = [
        ("PlanetaZen", "trab", F("mesa")),
        ("Pausa e Escolha — produtos digitais", "trab", F("spa")),
        ("Mudança para Valência", "vida", F("casa")),
        ("Independência financeira", "fin", F("moedas")),
        ("Desenvolvimento pessoal", "cresc", F("diario")),
        ("Estudo de idiomas", "cresc", F("livros")),
        ("Saúde e bem-estar", "saude", F("yoga")),
    ]
    for i, (nome, area, foto) in enumerate(projetos):
        itens.append(("projeto", f"p{i + 1}", {
            "nome": nome, "area": area, "estado": "ativo", "ordem": i, "foto": foto,
            "prazo": "", "resultado": "", "pronto": "", "metaId": "", "paiId": "",
        }))

    metas_2027 = [
        ("Primeiro ano em Valência", "vida", F("mar")),
        ("Pausa e Escolha com produtos à venda", "trab", F("spa")),
        ("Espanhol fluente no dia a dia", "cresc", F("livros")),
        ("Reserva de emergência completa", "fin", F("moedas")),
        ("Mover o corpo 4x por semana", "saude", F("yoga")),
    ]
    for i, (nome, area, foto) in enumerate(metas_2027):
        itens.append(("meta", f"m2027-{i + 1}", {
            "ano": "2027", "nome": nome, "area": area, "progresso": 0,
            "detalhe": "rascunho: defina como medir", "prazo": "dez 2027", "foto": foto, "ordem": i,
        }))

    itens.append(("modelo_dia", "dia-trabalho", {
        "nome": "Dia de trabalho",
        "blocos": [
            {"nome": "Rotina da manhã", "area": "saude", "inicio": 420, "fim": 510},
            {"nome": "Trabalho profundo", "area": "trab", "inicio": 540, "fim": 690},
            {"nome": "Almoço", "area": None, "inicio": 750, "fim": 810},
            {"nome": "Projetos pessoais", "area": "vida", "inicio": 840, "fim": 930},
            {"nome": "Pendências", "area": "neutro", "inicio": 990, "fim": 1050},
            {"nome": "Movimento", "area": "saude", "inicio": 1080, "fim": 1125},
        ],
    }))

    itens.append(("ciclo", "c2027-1", {"nome": "Ciclo 1 · 2027", "inicio": "2027-01-04", "metas": []}))
    return itens
