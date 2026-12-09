const formContato = document.getElementById("formContato");

const feedback = document.getElementById("feedbackContato");

formContato.addEventListener("submit", (event) => {
    //Impedir da página recarregar sem as informaçoes
    event.preventDefault();

    const nome = document.getElementById("nomeVisitante").value.trim();
    const mensagem = document.getElementById("msgVisitante").value.trim();
    
    //validador para verificar se esta vazio ou não
    if (nome === "" || mensagem === ""){
        feedback.style.color = "red";
        feedback.textContent = "Os campos precisam estar preenchidos!!"
        return;
    }

    //Formatar campo telefone
    const telefone = "5598984446267"
    const textoFormatado = "Texto vai aqui"

    //Formato url do Whatsapp
    const urlWhatsapp = `https://api.whatsapp.com/send?phone=${telefone}&$text=${encodeURIComponent(textoFormatado)}`;

    feedback.textContent = "Redirecionando para ZapZap..."
    feedback.style.color = " #3c5538";

    window.open(urlWhatsapp, "black");
    formContato.reset();

});