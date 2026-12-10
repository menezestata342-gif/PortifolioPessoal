<!DOCTYPE html>
<html lang="pt-BR">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Projetos - Thais Menezes</title>
  <link rel="stylesheet" href="css/style.css">
</head>
<body>
  <header id="topo" class="site-header" data-site-header>
    <div class="container header-inner">
      <a href="index.html" class="btn-voltar">⇦ Voltar á pagina inicial</a>

      <input type="checkbox" id="nav-toggle" class="nav-toggle-input" aria-label="Abrir ou fechar menu de navegação" data-nav-checkbox>
      <label for="nav-toggle" class="nav-toggle-btn" aria-controls="primary-navigation" data-nav-toggle>
        <span class="hamburger-lines" aria-hidden="true"></span>
        <span class="sr-only">Menu</span>
      </label>
    </div>
  </header>

  <main>
    <section class="pagina">
      <div class="container">
        <h1 class="info-title">Projetos</h1>

        <h2>Adivinhe o número</h2>
        <p>Estou pensando em um número de 1 a 100. Qual é?</p>

        <input type="number" id="chute">
        <button onclick="tentar()">Tentar</button>

        <p id="resultado"></p>
      </div>
    </section>
  </main>

  <script>
    var secreto = Math.floor(Math.random() * 100) + 1;

    function tentar() {
      var chute = Number(document.getElementById("chute").value);
      var resultado = document.getElementById("resultado");

      if (chute === secreto) {
        resultado.textContent = "Acertou! 🎉";
      } else if (chute < secreto) {
        resultado.textContent = "O número é maior ⬆️";
      } else {
        resultado.textContent = "O número é menor ⬇️";
      }
    }
  </script>
</body>
</html>