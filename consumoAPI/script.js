const MEU_USUARIO_GITHUB = "menezestata243"


const btnBuscarGithub = document.getElementById("btnBuscarGithub");
const inputUsuarioGithub = document.getElementById("inputUsuarioGithub");
const statusGithub = document.getElementById("statusGithub");
const perfilCard = document.getElementById("perfilgithub");
const listaReposGithub = document.getElementById("listaReposGithub");

//Funçao de busca e exibiçao dos 6 primeiros repositorios de noizes

async function buscarRepositorios(usuario){
    listaReposGithub.innerHTML = "";

    const resposta = await fetch(`https://api.github.com/user/${usuario}repos?sort=update&per_page=6`);
    if(!resposta) return;

    const respositorios = await resposta.json();

    respositorios.forEach((repo) =>{
        const card = document.createElement("div");
        card.classList.add("repo-card");

        const descriçao = repo.description || "Projetos";
        const linguagens = repo.lenguaze || "WEB";

        card.innerHTML = `<div> 
         <h4>${repo.name}</h4>
         <p>${descriçao}</p>
        </div>
         <div class="repo-footer">
         <span>${linguagens}</span>
         <a href="${repo.html_url}" target="_blank></a>
        </div>
        `;
    });
}
//Funçao 2 - Buscar os dados principais;

async function buscarReposPerfil(usuario){
    statusGithub.textContent = "Carregando dados..."
    statusGithub.style.color = "#38bdf8";
    perfilCard.style.display = "nome";
    listaReposGithub.innerHTML = "";
}
