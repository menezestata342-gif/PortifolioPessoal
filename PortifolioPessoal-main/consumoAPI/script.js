const MEU_USUARIO_GITHUB = "menezestata342-gif";

const btnBuscarGithub = document.getElementById("btnBuscarGithub");
const inputUsuarioGithub = document.getElementById("inputUsuarioGithub");
const statusGithub = document.getElementById("statusGithub");
const perfilCard = document.getElementById("perfilGithub");
const listaReposGithub = document.getElementById("listaReposGithub");

// Função 1: Busca e exibe os 6 repositórios mais recentes do usuário
async function buscarRepositorios(usuario) {
    listaReposGithub.innerHTML = "";

    const resposta = await fetch(`https://api.github.com/users/${usuario}/repos?sort=updated&per_page=6`);
    if (!resposta.ok) return;

    const repositorios = await resposta.json();

    repositorios.forEach((repo) => {
        const card = document.createElement("div");
        card.classList.add("repo-card");

        const descricao = repo.description || "Projeto desenvolvido durante os estudos.";
        const linguagem = repo.language || "Web";

        card.innerHTML = `
            <div>
                <h4>${repo.name}</h4>
                <p>${descricao}</p>
            </div>
            <div class="repo-footer">
                <span>● ${linguagem}</span>
                <a href="${repo.html_url}" target="_blank">Ver código →</a>
            </div>
        `;

        listaReposGithub.appendChild(card);
    });
}

// Função 2: Busca os dados principais do perfil e chama a busca de repositórios
async function buscarPerfilGithub(usuario) {
    statusGithub.textContent = "Carregando dados do GitHub...";
    statusGithub.style.color = "#38bdf8";
    perfilCard.style.display = "none";
    listaReposGithub.innerHTML = "";


    try {
        const resposta = await fetch(`https://api.github.com/users/${usuario}`);
    if (!resposta.ok) {
        throw new Error ("Usuário não encontrado no Github!");
    }

    const dados = await resposta.json();

    document.getElementById("avatarGithub").src = dados.avatar_url;
    document.getElementById("nomeGithub").textContent = dados.name || dados.login;
    document.getElementById("bioGithub").textContent = dados.bio || "Desenvolvedor WEB";
    document.getElementById("reposCountGithub").textContent = `${dados.public_repos} repositorios publicos`;
    document.getElementById("linkPerfilGithub").href = dados.html_url;

    perfilCard.style.display = "flex";
    statusGithub.textContent = "";

    // Carregar os repositorios logo após confirmar que o perfil existe
    await buscarRepositorios(usuario);
}
    catch(erro){
        statusGithub.textContet = erro.mensage;
        statusGithub.style.color = "red";
    }
}

//Evento 1. Busca manual de clicar no botão
btnBuscarGithub.addEventListener("click", () =>{
    const usuarioDigitado = inputUsuarioGithub.value.trim();
    if(usuarioDigitado === ""){
        statusGithub.textContent = "Digite um nome de usuário";
        statusGithub.style.color = "red";
        return;
    }
    buscarPerfilGithub(usuarioDigitado);
});

//Busca inicial do nosso repositorio;

buscarPerfilGithub(MEU_USUARIO_GITHUB);