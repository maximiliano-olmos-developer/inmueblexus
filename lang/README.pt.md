<p align="center">
  🌐 <a href="../README.md"><img alt="Español" src="https://img.shields.io/badge/Espa%C3%B1ol-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.en.md"><img alt="English" src="https://img.shields.io/badge/English-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.de.md"><img alt="Deutsch" src="https://img.shields.io/badge/Deutsch-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.fr.md"><img alt="Français" src="https://img.shields.io/badge/Fran%C3%A7ais-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.it.md"><img alt="Italiano" src="https://img.shields.io/badge/Italiano-161B22?style=flat-square&labelColor=0D1117"></a> <a href="README.pt.md"><img alt="Português" src="https://img.shields.io/badge/Portugu%C3%AAs-00D4FF?style=flat-square&labelColor=0D1117"></a>
</p>

<p align="center">
  <img src="../assets/banner.svg" alt="INMUEBLEXUS — Property Intelligence Platform" width="100%">
</p>

<p align="center">
  <img src="../assets/logo-inmueblexus-completo.png" alt="INMUEBLEXUS" width="220">
</p>

<p align="center">
  <a href="#what"><img alt="O QUE É" src="https://img.shields.io/badge/01-O%20QUE%20%C3%89-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#status"><img alt="ESTADO" src="https://img.shields.io/badge/02-ESTADO-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#shots"><img alt="CAPTURAS" src="https://img.shields.io/badge/03-CAPTURAS-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#how"><img alt="FUNCIONAMENTO" src="https://img.shields.io/badge/04-FUNCIONAMENTO-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#try"><img alt="EXPERIMENTAR" src="https://img.shields.io/badge/05-EXPERIMENTAR-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#scope"><img alt="ÂMBITO" src="https://img.shields.io/badge/06-%C3%82MBITO-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
  <a href="#limits"><img alt="LIMITES" src="https://img.shields.io/badge/07-LIMITES-0D1117?style=for-the-badge&labelColor=00D4FF"></a>
</p>

---

<a id="what"></a>
## 01 · O que é

**Investigue um imóvel com dados oficiais e obtenha um dossiê verificável.**

O INMUEBLEXUS é uma extensão do Chrome (Manifest V3) que consulta o **Catastro** espanhol a partir da **referência cadastral** de um imóvel e gera um **dossiê** em que cada dado traz a sua **fonte, data, estado de verificação e limitações**.

- **Piloto previsto:** Ilhas Canárias. Os dados não protegidos do Catastro cobrem toda a Espanha, exceto o País Basco e Navarra.
- **Projeto independente**, separado de «Orbital Intelligence».
- **Sem backend, sem contas, sem pagamentos.** Os dossiês ficam guardados no seu dispositivo.

---

<a id="status"></a>
## 02 · Estado real

**Versão 0.4.0 (não publicada) · Fase 0 e primeiro corte vertical (MVP técnico).** Os estados são literais: só se marca como testado o que foi realmente testado.

| Funcionalidade | Estado |
| --- | --- |
| Validar a referência cadastral (14 ou 20 caracteres) | ✅ Implementado, com testes unitários |
| Consulta ao Catastro: dados descritivos e coordenadas | ✅ Testado no Chrome com uma parcela **rústica** (7/12/2026) |
| Cada dado com fonte, data e estado | ✅ Visível nas capturas |
| Separador Mapa: vista de Espanha e ortofoto com marcador | ✅ Testado visualmente no Chrome |
| Comparar área declarada e cadastral | 🧪 Implementado, testado com respostas sintéticas |
| Lista de verificação de documentação | 🧪 Implementado |
| Dossiês guardados no dispositivo | 🧪 Implementado |
| Relatório básico imprimível / «Guardar como PDF» | 🧪 Implementado |
| Pesquisa de referências cadastrais em texto | 🧪 Novo na 0.2.0 |
| Botão para pesquisar no anúncio aberto (permissão `scripting`) | ⚠️ Por confirmar |
| Estimar a referência pela localização aproximada do anúncio (Consulta_RCCOOR) | 🧪 Implementado, testado com respostas sintéticas · ⚠️ não testado com anúncios e serviço reais |
| Pesquisa por morada (Consulta_DNPLOC) | 🧪 Implementado, testado com respostas sintéticas · ⚠️ não testado com o serviço real |
| Leitura automática do anúncio: referência ou localização aproximada (opcional) | 🧪 Implementado, testado com respostas sintéticas · ⚠️ não testado com anúncios reais |
| Exportar e importar dossiês (cópia JSON local) | 🧪 |
| Clique numa parcela do mapa para obter a referência | ⚠️ Por confirmar |
| Parcelas urbanas, vários imóveis por parcela, Canárias | ⚠️ Por confirmar |
| Condições de utilização dos portais e dos serviços do Catastro e do IGN | ⚠️ Por confirmar |

---

<a id="shots"></a>
## 03 · Capturas reais

Extensão 0.2.0 no painel lateral do Chrome com um anúncio aberto no separador (7/12/2026, parcela rústica em Vilalba, Lugo). Cada dado mostra fonte e data; «Morada» aparece como **não disponível** porque a fonte não devolveu nada: a extensão nunca preenche lacunas. Sem garantia de resultados para outras parcelas.

<p align="center">
  <img src="../assets/store/store-1-analizar.jpg" alt="Analisar: dados oficiais com fonte e data." width="100%">
</p>

<p align="center"><sub>Analisar: dados oficiais com fonte e data.</sub></p>

| | |
| :---: | :---: |
| <img src="../assets/store/store-2-mapa-espana.jpg" alt="Map / Mapa"> | <img src="../assets/store/store-3-mapa-ortofoto.jpg" alt="Orthophoto / Ortofoto"> |

> A página à esquerda pertence a um portal imobiliário de terceiros e serve apenas de contexto. **O INMUEBLEXUS não é afiliado a nenhum portal** e a extensão não extrai preço, fotos nem descrições dos anúncios: só pode procurar, a pedido, a referência cadastral no texto visível ou, na falta dela, a localização aproximada para **estimar** a parcela (sempre assinalada como estimativa).

---

<a id="how"></a>
## 04 · Como funciona

```mermaid
flowchart LR
    A(["✦ REFERÊNCIA<br/>escrita ou encontrada no anúncio"]) ==> B["✓ VALIDAR<br/>14 ou 20 caracteres"]
    B ==> C["⌕ CONSULTAR<br/>Catastro (dados não protegidos)"]
    C ==> D["▦ ANALISAR<br/>resposta XML"]
    D ==> E["◐ DOSSIÊ<br/>valor + fonte + data + estado"]
    E ==> F(["⇪ RELATÓRIO<br/>imprimível · PDF"])
    E -. "guardado no seu dispositivo" .-> G[("Dossiês locais")]
    D -. "valor em falta" .-> H["«Não disponível»<br/>nunca inventado"]
    classDef c1 fill:#062a3a,stroke:#00d4ff,stroke-width:2px,color:#e6fbff
    classDef c2 fill:#2a0f45,stroke:#a855f7,stroke-width:2px,color:#f3e8ff
    classDef c3 fill:#06301f,stroke:#34d399,stroke-width:2px,color:#e3fff3
    classDef c4 fill:#3a2a05,stroke:#fbbf24,stroke-width:2px,color:#fff7db
    class A,B c1
    class C,D c2
    class E,F,G c3
    class H c4
```

- **Verificar, não presumir.** Cada dado mostra fonte, data e estado de verificação.
- **Rastreabilidade.** Vinda dos ensaios não destrutivos: todo o resultado remonta à sua origem.
- **Nunca inventar.** Se a fonte não devolve um dado, aparece *não disponível*.
- **Os seus dados ficam no seu dispositivo.** Sem backend nem contas.
- **Permissões mínimas e a pedido.** O acesso ao Catastro é concedido explicitamente; `scripting` só é usado ao premir o botão de pesquisa no anúncio.
- **Estados honestos.** O que não está confirmado é marcado como tal.

---

<a id="try"></a>
## 05 · Experimentar a extensão

**Requisitos:** Node.js, npm e Chrome.

```bash
cd extension
npm install
npm run build     # type-check + build extension/dist
npm test          # 58 unit tests
```

1. Abra `chrome://extensions` → ative o **Modo de programador** → **Carregar sem compactação** → selecione `extension/dist`.
2. Clique no ícone da extensão: abre-se o painel lateral.
3. Prima **Permitir acesso ao Catastro**, escreva uma referência cadastral real (14 ou 20 caracteres; consta na nota de cobrança do IBI) e prima **Consultar Catastro**.
4. Guarde o dossiê e abra o **Relatório básico**. Na página do relatório, **Descarregar PDF** abre a caixa de impressão: escolha «Guardar como PDF».

> **Importante:** a análise da resposta XML do Catastro foi testada com respostas sintéticas e, manualmente, com uma parcela rústica real. Faltam casos urbanos, parcelas com vários imóveis e as Canárias. Se um dado surgir como «não disponível» ou aparecer um erro de formato, [abra uma issue](../../../issues) com a mensagem (sem dados pessoais) e corrigiremos o analisador.

---

<a id="scope"></a>
## 06 · O que faz e o que não faz

| ✅ Faz | ⛔ Não faz (ainda) |
| --- | --- |
| Valida a referência cadastral | Extrair preço, fotos ou descrições dos portais |
| Consulta o Catastro: dados descritivos e coordenadas | Pesquisar por morada |
| Mostra cada dado com fonte, data e estado | Urbanismo |
| Compara área declarada e cadastral | Ónus e dívidas |
| Lista de verificação de documentação | Estimativas de obras e investimento |
| Separador Mapa com as parcelas do Catastro | Contas, pagamentos e backend |
| Dossiês guardados no dispositivo |  |
| Relatório básico imprimível |  |

Do portal só procura, **a pedido**, a referência cadastral no texto visível. **Nada da coluna da direita é apresentado como funcional.**

---

<a id="limits"></a>
## 07 · Limitações conhecidas

- Testado com **uma** parcela rústica real; casos urbanos, multi-imóvel e Canárias pendentes.
- O botão de pesquisa no anúncio e o clique na parcela estão **por confirmar**.
- As condições de utilização dos portais e dos serviços do Catastro e do IGN ainda têm de ser revistas antes de publicar.
- A versão 0.4.0 **não está publicada** na Chrome Web Store.

---

## 08 · Contacto

Projeto de **Maximiliano Olmos Sánchez** — programador independente, antigo inspetor de ensaios não destrutivos na aeroespacial.

<p>
  <a href="https://github.com/maximiliano-olmos-developer"><img alt="GitHub" src="https://img.shields.io/badge/GITHUB-181717?style=for-the-badge&logo=github&logoColor=white"></a>
  <a href="https://www.linkedin.com/in/maximiliano-olmos-sanchez"><img alt="LinkedIn" src="https://img.shields.io/badge/LINKEDIN-0A66C2?style=for-the-badge&logo=linkedin&logoColor=white"></a>
</p>

<p align="center"><sub>Think · Build · Ship · Evolve</sub></p>
