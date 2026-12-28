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

## Atualizar o calendário

Com a conta correta conectada ao GitHub CLI e o escopo `read:user`, execute `python scripts/update_calendar.py` na raiz. O script consulta o calendário agregado e valida o intervalo e o total antes de substituir o JSON.

Outra opção é abrir [o calendário de meuNobre](https://github.com/users/meuNobre/contributions) com a sessão do titular, conferir o total e salvar a página em HTML fora do repositório. Use `python scripts/update_calendar.py --html caminho/do/calendario.html`. Publique somente o JSON gerado com o frontend. O arquivo HTML e as credenciais ficam fora do site.

### Sincronização automática no Windows

Use o GitHub CLI autenticado como `meuNobre` com acesso de escrita ao portfólio. Para acrescentar o escopo de leitura do perfil a uma sessão que ainda não o tenha, use `gh auth refresh -h github.com -s read:user`. A credencial permanece no GitHub CLI. Não coloque tokens no frontend.

Com Python 3.11 e `gh` no PATH, execute `.\scripts\install-calendar.ps1` no PowerShell. O instalador copia o script revisado para `%LOCALAPPDATA%\NobreIDE\Calendar`. Execute o instalador novamente para atualizar essa cópia após mudanças no script.

A tarefa `NobreIDE Calendar` roda diariamente às 9h locais na sessão do usuário e tenta recuperar uma execução perdida quando possível. O PC precisa ter conexão, uma sessão iniciada e autorização válida no GitHub CLI. Consulte `status.txt` nessa pasta para conferir a última execução.

`python scripts/update_calendar.py --publish` executa a mesma sincronização imediatamente. A consulta pede apenas a identificação da conta e o calendário agregado. Só há commit quando os dados mudam. A publicação usa a versão atual de `assets/activity.json` na `main` para evitar sobrescrever uma edição concorrente. A autoria técnica separa essas atualizações das contribuições pessoais. Use `git pull --ff-only` antes de iniciar trabalho local.

Para interromper o agendamento, use `Disable-ScheduledTask -TaskName 'NobreIDE Calendar'`. Para removê-lo, use `Unregister-ScheduledTask -TaskName 'NobreIDE Calendar'`.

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
