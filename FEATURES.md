# 7Champ — Funcionalidades e Diferenciais

Fantasy-draft de Fórmula 1 histórica: você monta uma grid de pilotos e carros
de qualquer época (1950 até hoje), disputa uma mini-temporada de 5 corridas
simuladas, e tenta vencer o campeonato de Pilotos ou de Construtores. Tudo
gratuito, sem conta, direto no navegador.

## Como se joga

- **2 modos de jogo**
  - **Modo 1 — Skill Duel**: você draft 2 pilotos que dividem 1 carro
    (mesma máquina, comparação pura de habilidade).
  - **Modo 2 — Garage Build**: você draft 1 piloto + monta um carro
    especulativo combinando motor de um ano/equipe e chassi de outro
    ano/equipe (2 sorteios de carro, não 1).
- **Draft às cegas**: os picks são revelados como cartas misteriosas, uma de
  cada vez (piloto(s) primeiro, depois motor/chassi ou carro), com animação
  de embaralhar antes de virar a carta. No Modo 2, a tela é uma "oficina de
  boxes": um carro de F1 em pixel-art grande, com a região de cada peça
  (piloto/motor/chassi) pintada de cinza até ser sorteada, aí recolorindo
  pra cor daquela peça — dá a sensação de montar o carro peça por peça, com
  uma bandeja de peças logo abaixo.
- **Budget e rerolls**: você começa com 120 de orçamento e pode pagar para
  rerolar um pick até 3 vezes, com custo progressivo (15 / 30 / 60) —
  decidir quando aceitar o que veio ou torrar orçamento numa nova tentativa
  é a tensão central do draft. No Modo 2, piloto/motor/chassi são
  rerolados independentemente, cada um consumindo do mesmo orçamento de 3
  rerolls. No modo Budget Cap (ver seção dedicada abaixo), esse orçamento
  vira moeda real de mercado e passa a cobrir também o valor de
  contratação de cada piloto/equipe, não só os rerolls.
- **Grid histórico real**: todo piloto, carro e ano vem de dados reais de F1
  (via API Jolpica-F1) — de 1950 até a última temporada completa. Não existe
  combinação inventada nos pilotos/carros de preenchimento (fillers) do
  resto da grid, e nenhuma equipe se repete dentro do mesmo grid — cada uma
  das 20 vagas é de uma equipe real diferente.

## Sistema de ratings

- **Driver Rating** e **Car Rating** (0–99), calculados a partir do
  desempenho histórico real daquele piloto/carro na temporada de origem.
- **Adaptation Factor** (±15): ajuste que reflete o quão bem aquele piloto
  se adapta àquele carro específico, relevante nas combinações do Modo 2.
- **Final Rating** (0–100): nota final de poder de fogo do pick, média do
  Driver Rating e Car Rating ajustada pelo Adaptation Factor — é a nota
  que decide o resultado das corridas.
- **Badge de rating vistoso** no reveal do draft: 4 níveis visuais (cinza →
  amarelo → vermelho/laranja de destaque → dourado pulsante para picks de
  90+), pra dar um momento de suspense/recompensa a um pick muito bom.

## Garage Build — Cálculo de Rating (Modo 2)

Substitui o antigo "sortear 1 carro pronto de um ano" por uma montagem
especulativa em 2 peças, evitando qualquer tentativa de simular física real,
inviável para décadas sem dados de engenharia estruturados.

Motor (sorteado de um ano/equipe) gera o Power Score (0–99). Chassi
(sorteado de outro ano/equipe, aero incluída) gera o Handling Score (0–99).
Ambos vêm direto da mesma fórmula do Car Rating já usada no resto do jogo;
ajustes editoriais de curadoria por era/equipe (ex: motor turbo Honda 1988
com Power mais alto, chassi Red Bull da era Newey com Handling mais alto)
ficam para uma etapa futura de refinamento, do mesmo porte do trabalho de
curadoria de dados de pista.

```
FinalCarRating = (PowerScore_motor × 0.5) + (HandlingScore_chassi × 0.5)
```

FinalCarRating entra no Final Rating normalmente, no lugar do Car Rating de
carro único. Como motor e chassi podem vir de equipes/anos completamente
diferentes, não existe uma equipe real por trás da montagem — o campeonato
de Construtores e o Álbum de figurinhas tratam a construção do jogador de
forma genérica, como "Your Team" (o Álbum registra só a figurinha do
piloto nesse modo). Não há penalidade por combinação anacrônica, como motor
de 2020 com chassi de 1960 — isso é o ponto central do modo, não um erro.
Combinações com gap extremo entre os anos do motor e do chassi recebem um
selo visual "Extreme Mismatch", reaproveitando a linguagem visual do badge
de rating e a lógica de raridade que já existe pros combos hipotéticos.

## Budget Cap — Valor de Mercado (Modo Opcional)

Quando ativado, o orçamento passa a ser um teto de mercado em milhões de
dólares, no estilo do cost cap real de equipe da F1, cobrindo tanto a
contratação dos picks quanto os rerolls — tudo saindo do mesmo bolo.

Cada piloto sorteado tem um preço estimado em milhões, derivado do Driver
Rating numa curva não linear: pilotos lendários (90+) custam
desproporcionalmente mais que pilotos medianos, espelhando como salários
reais de F1 funcionam. A mesma lógica vale para equipe/carro, derivada do
Car Rating — carros historicamente dominantes custam mais que carros
medianos ou fracos. No Modo 2, motor e chassi são precificados
separadamente pela mesma curva.

O teto total é fixo em $140M, e a soma de todos os picks confirmados não
pode ultrapassá-lo. Rerolls consomem o mesmo teto, com custo em milhões
também progressivo a cada uso (mais barato que o custo de contratar um
pick, pra não engolir o teto sozinho), reforçando a tensão entre gastar
em um pick melhor ou guardar orçamento pra poder rerolar depois. O
sorteio da equipe/carro é restrito ao orçamento restante: no Modo 1, os
2 pilotos são sorteados primeiro (livremente), e só então o carro
compartilhado é sorteado entre opções que ainda cabem no que sobrou depois
dos dois; no Modo 2, motor e chassi são sorteados nessa mesma lógica, um
depois do outro, cada um restrito ao que sobrou do anterior — o jogo
resorteia dentro do próprio pool de opções daquele ano até achar algo que
caiba, ou fica com a opção mais barata encontrada, garantindo que o draft
às cegas nunca trave nem empurre o jogador pra uma dívida matemática. O
custo de cada pick reaproveita a mesma curva não linear (`costFromRating`)
já usada em todo o resto do jogo — não é um sistema de preço separado.

## Simulação de corrida

Cada corrida da mini-temporada roda numa simulação orientada a eventos, não
é só "quem tem rating maior vence": incidente na largada, safety car,
bandeira vermelha, chuva surpresa, DNF (com penalidade de grid herdada
para a próxima corrida), degradação de pneus progressiva, janelas de
ultrapassagem, disputa acirrada na última volta, decisão dos comissários e
foto de chegada. Cada circuito tem estatísticas próprias — carga
aerodinâmica, desgaste de pneu, chance de chuva, dificuldade de
ultrapassagem — que pesam no evento.

## Mini-temporada e campeonato

5 corridas são sorteadas entre 20 circuitos reais, cada um com o traçado
extraído de referências reais (mapas do Wikimedia Commons), não desenhado
à mão — inclusive detalhes como o cruzamento em "8" de Suzuka. O sistema
de pontos é igual ao da F1 atual (25-18-15-12-10-8-6-4-2-1) — grid de 20,
só os 10 primeiros pontuam, exatamente como nas regras reais — com duplo
campeonato de Pilotos e Construtores (agrupados por equipe+ano — um
Ferrari '75 e um Ferrari '05 contam como carros diferentes). Vencer
qualquer um dos dois campeonatos conta como vitória da partida.

A tela de resultado final destaca claramente qual(is) linha(s) da tabela
são do jogador, com cor de destaque e ícone. O share grid resume a
mini-temporada em emojis (🟩 pódio / 🟨 pontos / 🟥 fora), copiável com um
clique ou compartilhável via share sheet nativo do dispositivo, no estilo
Wordle.

A tela pós-temporada traz 3 CTAs de continuidade: "Draw New Grid" (nova
partida), "View Your Stickers" (com contador de figurinhas novas ganhas
naquela partida) e "Challenge Friends With This Result", que leva pro Grid
Rivals já pré-preenchido com o mesmo modo e Budget Cap da partida que
acabou de terminar.

## Grid Rivals (Desafios entre Amigos)

Modo de campeonato compartilhado — os jogadores não jogam partidas
separadas com resultados comparados depois: eles competem dentro da mesma
corrida, uns contra os outros.

Exige login (Supabase Auth) tanto pra criar quanto pra entrar num desafio —
diferente do Modo 1 e 2, que continuam livres de conta. O nome do jogador
vem pré-preenchido do perfil (Google ou email), mas continua editável.

Um jogador cria um desafio, escolhendo modo e, opcionalmente, o Budget Cap,
e recebe um link único pra mandar pra até 2 amigos (3 jogadores no total
por desafio). A partir da criação, os jogadores têm uma janela de 5
minutos pra entrar pelo link e começar o draft. Passado esse tempo, o
desafio segue só com quem entrou a tempo — as vagas não preenchidas por um
jogador humano são completadas automaticamente por preenchimento
histórico de IA, e a corrida nunca é cancelada por falta de participante.

Cada jogador que entrou faz seu próprio draft às cegas, sem ver os picks
dos outros em tempo real — a tela de lobby mostra só o status de progresso
de cada participante. Todos os picks entram juntos no mesmo grid de 20: no
Skill Duel, cada jogador vira uma equipe real dentro do campeonato, com
seus 2 pilotos dividindo o carro sorteado; no Garage Build, cada
jogador entra com 1 piloto e seu carro especulativo. As vagas restantes
são preenchidas com combinações históricas reais, como nos outros modos.

Todos correm a mesma sequência de 5 pistas, e a corrida roda como uma
simulação única e compartilhada — não são simulações idênticas em
paralelo, e sim o mesmo evento pra todos, com os mesmos acontecimentos
aleatórios. Cada jogador tem uma única tentativa, sem redraft. A partir do
momento em que confirma o draft e começa a mini-temporada, tudo se torna
auto-controlado pelo sistema, com telas de loading quando necessário pra
evitar que um jogador precise esperar manualmente pelos outros entre uma
corrida e outra — a mini-temporada sempre chega a um resultado final.

A classificação final de Pilotos e de Construtores reúne os jogadores
humanos e o preenchimento de IA numa única tabela, mostrando exatamente
onde os picks de cada jogador terminaram frente aos rivais e ao campo.
Nome duplicado e desafio já lotado são tratados como erro pelo backend, e
cada jogador só entra uma vez por desafio. Os dados do desafio ficam no
Supabase, não no navegador — é o único dado do jogo hoje que não é local,
porque por definição precisa ser visto por mais de uma pessoa.

## Match History (Histórico de Partidas)

Histórico de todas as mini-temporadas já jogadas: data, modo, picks e
resultado. Uma detecção automática de combo raro marca combinações em que
o gap entre o ano do piloto e o ano do carro é grande — picks hipotéticos
ou carro compartilhado improvável. A conquista "SevenChamp" desbloqueia
após vencer 7 mini-temporadas. Cada linha do histórico tem seu próprio
botão de share, gerando o mesmo resumo em emojis estilo Wordle da tela
pós-temporada, ou o share sheet nativo do dispositivo — não é preciso ter
acabado de jogar pra compartilhar um resultado passado. O progresso é
salvo localmente no navegador desde o início, e sincronizado com a conta
do jogador (Supabase Auth, email/senha — login via Google está planejado
pra uma versão futura) sempre que
logado — o localStorage continua sendo a fonte de verdade e o fallback
offline; a conta é só um espelho. Modo 1 e 2 continuam totalmente
jogáveis sem login; um aviso dispensável aparece na primeira
mini-temporada concluída (e, de forma mais discreta, no próprio Match
History) sugerindo login pra salvar o progresso, sem bloquear nada.

## Sticker Album (Álbum de Figurinhas)

Álbum de colecionismo, estilo figurinha Panini, separado do Match History.
O jogador ganha a figurinha de um piloto/equipe apenas ao completar a
mini-temporada inteira usando aquele piloto/equipe, incentivando terminar
partidas, não só começar. No Garage Build, só a figurinha do piloto é
registrada, já que não existe uma equipe real por trás da montagem
motor+chassi pra colecionar.

Cada piloto ou equipe tem uma única figurinha, independente do ano — jogar
de novo com um piloto/equipe já colecionado não gera duplicata, porque a
figurinha representa a identidade do piloto ou equipe, não o ano
específico. A raridade visual reaproveita a mesma lógica do badge de
rating do draft, do cinza ao dourado pulsante, a partir do Driver/Car
Rating real daquele pick. Figurinhas conquistadas através de uma
combinação já detectada como rara ganham uma borda ou efeito visual
especial, diferenciando-as de uma figurinha comum do mesmo piloto.

O álbum é organizado por década real (1950s, 1960s... 2020s), mostrando só
as décadas com pelo menos 1 figurinha coletada. Como não existe um total
real de figurinhas — o universo de pilotos e equipes vem dinamicamente da
API por temporada — uma barra de progresso mostra a distância até o
próximo marco de uma escada fixa (10, 25, 50, 100, 200, 400, 800, e depois
a cada 400), sempre dando um próximo objetivo claro. Na primeira visita, um
tutorial em growl de 5 cartões explica raridade, bordas de tier, combos
raros e organização por década, terminando com um CTA direto de volta pro
draft — mostrado só uma vez por navegador. O progresso é salvo localmente,
seguindo a mesma lógica do Match History.

## Página inicial (recap do jogador recorrente)

Quem já tem histórico salvo vê, na própria hero da home, um resumo rápido
com a melhor colocação já alcançada no campeonato de Pilotos e o total de
figurinhas coletadas, com atalhos diretos pra History e pro Album. Quem
ainda não jogou nenhuma partida não vê essa seção, mantendo a tela limpa
no primeiro acesso.

## Identidade visual

Tema escuro com vermelho de F1 e tipografia Titillium Web. Os ícones são
100% em pixel-art desenhados sob medida — capacete, carro, troféu,
bandeira, semáforo de largada — com zero emoji na interface do jogo; a
única exceção é o texto do share grid, que usa emoji de propósito por ser
um formato pensado pra colar em chat e redes sociais. As bandeiras de
nacionalidade dos pilotos são SVGs reais, não emoji, já que emoji de
bandeira não renderiza como imagem no Windows — só as cerca de 40
nacionalidades que realmente aparecem no jogo ficam embutidas no build,
mantendo o pacote final enxuto. Uma sequência de largada animada ("Lights
Out") roda antes de cada corrida.

## Infraestrutura

O jogo é hospedado na Cloudflare Workers, na borda, com deploy automático
a cada push via integração Git. Produção e teste rodam em projetos
Cloudflare Workers distintos, cada um ligado a seu próprio projeto
Supabase, para que mudanças em desenvolvimento nunca toquem dados reais de
jogadores. Os dados históricos da API Jolpica-F1 são cacheados em
Cloudflare KV. O Supabase (Postgres) guarda os dados do Grid Rivals — o
único dado multi-jogador do app — via PostgREST, acessado só do lado
servidor com chave de serviço, nunca exposto ao navegador do jogador.

Login (Supabase Auth) usa um padrão diferente: a chave anon, essa sim
pública por design, acessa diretamente do navegador as tabelas de conta
(match_history_entries, stickers, achievements), protegidas por Row Level
Security (auth.uid() = user_id) em vez de um proxy no servidor — é o
padrão idiomático do Supabase pra dado por-usuário, e não precisa de
endpoint próprio.
Migrações de banco são versionadas, no estilo Flyway, via Supabase CLI:
cada mudança de schema vira um arquivo SQL em `supabase/migrations/`,
aplicado nos dois bancos com um único comando.

## Backlog de Ideias de Originalidade

Ideias discutidas para reforçar diferenciação frente a concorrentes
diretos (16Wins, F1-0, F1 Draft), registradas aqui para priorização
futura:

- Curadoria de Power/Handling por era no Garage Build — cerca de
  700-900 entradas a definir manualmente, do mesmo porte do trabalho de
  curadoria de dados de pista.
- Team Radio com personalidade por era: frase fictícia de rádio de equipe
  em certos eventos da corrida, com tom que muda pela década do piloto.
- Curva ou momento nomeado no evento, citando o nome real da curva onde
  aconteceu uma ultrapassagem ou incidente, já que os traçados são reais.
- Underdog Multiplier: bônus de pontuação quando um pick de orçamento
  baixo supera um pick de orçamento alto no resultado, recompensando
  acerto de avaliação, não só quem gastou mais.
- Desafio semanal curado, com tema editorial intencional além do sorteio
  aleatório padrão, gerando conteúdo recorrente e conversa entre
  jogadores.
- Constructor Legacy: painel somando o desempenho histórico do jogador
  por equipe/construtor ao longo de todas as partidas.
- Denominador real de figurinhas, construído a partir de um roster
  mestre de todos os pilotos e equipes já classificados na F1 desde 1950,
  via crawl completo da API Jolpica.
- Código de figurinha compartilhável, resgatável por um amigo sem exigir
  login de nenhum dos dois lados.
- Reação pós-resultado no Grid Rivals: depois que a mini-temporada
  compartilhada termina, cada jogador pode deixar uma reação rápida
  pré-definida na linha de resultado de outro jogador na classificação
  final.
- Ghost Rival: desafiar um resultado passado do próprio Match History ou
  de um Grid Rivals anterior, reaproveitando a mesma seed de pistas
  daquela partida, em vez de depender de uma pessoa real.
- Revanche automática no Grid Rivals: botão "Rematch" na tela de
  resultado que já cria um novo desafio com os mesmos jogadores, mas com
  seed nova, seguindo a mesma regra de janela de 5 minutos e
  preenchimento por IA do Grid Rivals.
