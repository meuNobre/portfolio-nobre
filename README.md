# NobreIDE

O site usa módulos JavaScript nativos. Para abrir o projeto localmente, execute o comando na raiz e visite [127.0.0.1:5501](http://127.0.0.1:5501/).

```sh
python -m http.server 5501 --bind 127.0.0.1
```

Não há etapa de compilação. Para publicar o site estático, use `index.html`, `styles.css`, `components.css`, `script.js`, `github-api.js` e as pastas `js/` e `assets/`. Inclua `discloud.config` se usar Discloud.

## Navegação

- Ctrl ou Cmd + K abre a busca. As setas percorrem os resultados e Enter abre o arquivo.
- Nas abas, use as setas laterais, Home, End e Delete. O caminho também aceita links diretos como `#projects`.
- Clique em Ln/Col para pular para uma linha da régua visual. A coluna representa a posição horizontal no editor.
- No terminal, digite `help`. Use as setas para recuperar comandos. O interpretador aceita apenas comandos locais do portfólio.
- O tema e as preferências ficam no navegador. Movimento reduzido do sistema tem prioridade.

## Projetos e mentoria

Em [Projetos](https://portfolio-nobre-five.vercel.app/#projects), a demonstração do MyFeedback usa dados de exemplo. É possível editar o nome e as notas, confirmar os dois departamentos e baixar o relatório em PNG. Alterar uma nota reabre a avaliação daquele departamento. O navegador gera a imagem localmente e descarta os dados ao recarregar a página.

A seção de mentoria apresenta as equipes e aponta para o [Robótica Sem Limites](https://robotica-sem-limites.vercel.app/).

## Serviços

O GitHub usa a API pública de `meuNobre`, sem token. O calendário combina atividade pública e privada da conta em uma cópia datada. O navegador recebe exclusivamente datas, contagens e níveis de intensidade em `assets/activity.json`. A sincronização do site relê esse arquivo e atualiza os dados dos repositórios públicos. Se a API estiver indisponível, os links continuam funcionando. O Flask em `backend/` é legado e não é necessário para servir o site.

O formulário em `js/contact.js` envia JSON ao serviço de contato existente. A confirmação requer resposta HTTP de sucesso com `success` verdadeiro. O cliente preserva o rascunho se houver erro. Nunca inclua arquivos de ambiente no material publicado.

## Calendário no GitHub Actions

[Calendário de contribuições](https://github.com/meuNobre/portfolio-nobre/actions/workflows/calendar.yml) roda em um runner do GitHub todos os dias às 09h17 de Fortaleza (12h17 UTC). Também aceita execução manual pela opção **Run workflow** na branch `main`. O modo de verificação testa o JSON publicado e as regras de privacidade sem consultar a conta nem gravar no repositório.

1. Crie um [token clássico exclusivo para o calendário](https://github.com/settings/tokens/new?scopes=read%3Auser&description=NobreIDE%20Calendar) na conta `meuNobre` com apenas `read:user`. Escolha a validade e agende a renovação.
2. Salve o valor em [Settings → Secrets and variables → Actions](https://github.com/meuNobre/portfolio-nobre/settings/secrets/actions) como `CALENDAR_READ_TOKEN`. Para renovar, substitua o valor desse mesmo segredo.
3. Execute o workflow sem marcar o modo de verificação. Confira o total no log da consulta e o [calendário no site](https://portfolio-nobre-five.vercel.app/#projects).

O token pessoal fica restrito à consulta GraphQL do calendário. A etapa de publicação usa o `GITHUB_TOKEN` temporário do repositório e registra apenas `assets/activity.json` quando houver alteração. A autoria do bot evita que sincronizações aumentem o total pessoal. Token ausente, expirado, com permissões extras ou de outra conta interrompe o fluxo antes da gravação. Não há substituição pelos números públicos.

Para atualizar manualmente em uma cópia local, execute `python scripts/update_calendar.py` com a conta correta no GitHub CLI e o escopo `read:user`. Para importar um calendário salvo no navegador, use `python scripts/update_calendar.py --html caminho/do/calendario.html`. Mantenha o HTML e as credenciais fora do repositório.

Em instalações antigas, desative a tarefa do Windows após conferir a primeira execução completa no GitHub com `Disable-ScheduledTask -TaskName 'NobreIDE Calendar'`.

## Testes

Na raiz, execute `python -m unittest discover -s tests -p "test_*.py"` para validar a exportação e as condições de publicação sem acessar o GitHub.

Com o site rodando, Node.js 22 ou superior e Chrome instalado, execute em outro terminal.

```sh
cd tests
npm ci
npm test
```

A suíte Playwright usa axe-core e intercepta GitHub e contato. A variável `PORTFOLIO_URL` permite alterar o endereço de teste. Os testes não enviam e-mails.

## Recursos

Manrope e JetBrains Mono vêm do Fontsource. Ícones de Lucide e Simple Icons. Logos de Devicon e Flet. O Prism inclui apenas o núcleo e as gramáticas C-like e JavaScript. As licenças ficam em `assets/fonts` e `assets/vendor`. O retrato em pixel art na orla de Fortaleza foi criado a partir de referências pessoais. A ilustração foi criada para o projeto com ImageGen e distribuída em WebP.
