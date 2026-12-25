# DATAGUARD: website

Site estático em HTML, CSS e JavaScript, sem dependências nem passo de compilação.

## Ver no computador

Abra `index.html` no browser. Também pode usar um servidor local:

    python3 -m http.server 8000

e abrir http://localhost:8000

## Pôr online

Envie todo o conteúdo desta pasta para o alojamento (Netlify, Vercel, GitHub Pages, cPanel…), com `index.html` na raiz.

## Estrutura

| Ficheiro | Conteúdo |
|---|---|
| `index.html` | Home |
| `services.html` | Services |
| `industries.html` | Industries |
| `about.html` | About us |
| `contact.html` | Contact |
| `css/style.css` | Todos os estilos. Cores e espaços estão em `:root` |
| `js/main.js` | Padrão de módulos, painéis, avaliação de camadas e formulário |
| `assets/` | Fontes, imagens, logótipos e ícone |

O cabeçalho e o rodapé repetem-se nas cinco páginas: uma alteração ao menu faz-se em todas.

## Antes de publicar

1. **Formulário.** Enquanto `data-endpoint` estiver vazio em `contact.html`, a mensagem de sucesso aparece mas **nada é enviado**. Coloque ali o endereço de um serviço que aceite JSON por POST (o seu servidor, Formspree ou semelhante):

       <form class="form" data-endpoint="https://…" …>

   Campos enviados: `name`, `company`, `email`, `phone`, `service`, `message`, `consent`.
2. **Contactos.** A morada e o telefone no rodapé são exemplos.
3. **Privacidade.** O formulário recolhe dados pessoais: junte uma política de privacidade e ligue-a ao texto de consentimento.

## Licenças

- Hubot Sans e Mona Sans: SIL Open Font License 1.1 (em `assets/fonts/`).
- `it-office.jpg`: fotografia de cottonbro studio, Pexels. As pessoas não são colaboradores da DATAGUARD.
