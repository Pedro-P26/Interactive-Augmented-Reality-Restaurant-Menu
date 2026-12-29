const messages = {
  pt: {
    title: 'Cantinho do Pedro - Carta digital', description: 'Explora a carta do Cantinho do Pedro em 3D e realidade aumentada.',
    home: 'Cantinho do Pedro, início', navigation: 'Navegação principal', house: 'CARTA DA CASA', help: 'Como funciona', ourMenu: 'A nossa carta',
    heading: 'À mesa com o Pedro', intro: 'Pratos, bebidas e sobremesas. Escolhe uma opção para a explorar em 3D.', motto: 'DESDE A PRIMEIRA GARFADA',
    interactive: 'Ementa interativa', categories: 'Categorias da ementa', skip: 'Saltar para a ementa', error: 'Não foi possível abrir a ementa.', retry: 'Tentar novamente', connection: 'Verifica a ligação e tenta novamente.',
    preview: 'Visualização 3D do produto', explore: 'EXPLORAR EM 3D', loadingDish: 'A preparar o teu prato…', controls: 'Controlos do modelo 3D',
    rotateLeft: 'Rodar para a esquerda', rotateRight: 'Rodar para a direita', zoomOut: 'Diminuir modelo', zoomIn: 'Aumentar modelo', reset: 'Repor vista',
    gesturePreview: 'Arrasta para rodar · Usa + e − para aproximar', ingredients: 'Ingredientes', ingredientsLink: 'Conhecer os ingredientes',
    viewAR: 'Ver na minha mesa', cameraHint: 'Ativa a câmara e aponta para o marcador na carta.', previous: 'Anterior', next: 'Seguinte', previousLabel: 'Produto anterior', nextLabel: 'Produto seguinte',
    onMenu: 'Na carta', select: 'Seleciona uma opção', products: 'Produtos desta categoria', footer: 'Projeto académico · Carta demonstrativa', about: 'Sobre a carta',
    ar: 'Ementa em realidade aumentada', back: 'Voltar à ementa', connecting: 'A ligar a câmara…', guide: 'Aponta para o marcador da carta', guideText: 'Mantém a carta bem iluminada e o quadrado inteiro visível.', markerAlt: 'Exemplo do marcador Hiro que deves enquadrar',
    photo: 'Guardar fotografia AR', arGesture: 'Desliza para rodar · Usa dois dedos para ampliar', arChoices: 'Escolher produto em AR', close: 'Fechar janela', noScript: 'Ativa o JavaScript para explorar a ementa e os modelos 3D.',
    choices: n => `${n} escolhas à tua espera`, of: 'de', loadingModel: 'A carregar o produto…', modelError: 'O modelo não carregou.', previewError: 'O modelo 3D não carregou. Podes continuar a consultar os ingredientes.',
    discover: 'À DESCOBERTA DO SABOR', listen: '▷ Ouvir descrição', stop: '■ Parar descrição',
    helpTitle: 'Uma nova perspetiva à mesa.', steps: [
      ['Escolhe o que te apetece.', 'Percorre os pratos, as bebidas e as sobremesas. Arrasta o modelo ou usa os controlos para o observar.'],
      ['Descobre os ingredientes.', 'Abre os detalhes de cada produto. Podes também ouvir a descrição, quando o navegador o permitir.'],
      ['Leva a experiência para a mesa.', 'Toca em “Ver na minha mesa”, permite o acesso à câmara e aponta para o marcador quadrado Hiro na carta.']],
    openCard: 'Abrir carta com marcador ↗', markerHelp: 'A carta pode estar impressa ou aberta noutro ecrã. Mantém o marcador inteiro visível e evita reflexos.',
    aboutText: 'Restaurante fictício criado para este projeto académico. Os produtos, receitas e preços são demonstrativos.', aboutTech: 'A carta utiliza A-Frame e AR.js para apresentar os modelos 3D e a realidade aumentada. As proporções apresentadas são ilustrativas.', credits: 'Consultar fontes e créditos ↗',
    found: 'Marcador encontrado', searching: 'À procura do marcador', photoReady: 'Fotografia preparada para guardar.', photoError: 'Não foi possível captar a fotografia. Verifica se o marcador está visível.',
    cameraUnavailable: 'CÂMARA INDISPONÍVEL', cameraTitle: 'Vamos resolver isto.', continue: 'Continuar a explorar', cameraDenied: 'Não foi possível aceder à câmara. Permite o acesso nas definições do navegador e volta a tentar.',
    cameraTimeout: 'A câmara não respondeu. Verifica a autorização de acesso e se está a ser utilizada por outra aplicação.',
    cameraNative: 'Este dispositivo não disponibiliza a câmara à experiência AR. Verifica a permissão de câmara e atualiza o Android System WebView.',
    cameraHttps: 'Para usar a câmara no telemóvel, abre a aplicação num endereço HTTPS e num navegador com suporte de câmara. Um endereço HTTP da rede local não permite esta função.',
    printTitle: 'Carta e marcador AR', printSubtitle: 'CARTA DIGITAL · EXPERIÊNCIA EM REALIDADE AUMENTADA', backMenu: 'Voltar à ementa', qrLink: 'Ligação para abrir a aplicação', updateQr: 'Atualizar QR', print: 'Imprimir carta', preparing: 'A preparar a carta…', markerHere: 'APONTAR A CÂMARA AQUI', printHeading: 'A tua ementa, em outra dimensão.',
    printSteps: ['Abre a app Cantinho do Pedro ou lê o QR após a instalação.', 'Escolhe um produto e toca em “Ver na minha mesa”.', 'Aponta para o marcador quadrado ao lado.'],
    printFooter: 'Recriação académica sem ligação oficial ao restaurante · Preços e receitas demonstrativos · Consulta os ingredientes na aplicação.',
    qrMissing: 'Introduz o endereço HTTPS onde publicaste a aplicação. O marcador já pode ser impresso.', qrAvailable: 'QR disponível após definir o endereço da aplicação.', qrApp: 'Este QR abre a app Android instalada. A instalação do APK é necessária antes de o utilizar.', qrUpdated: 'QR atualizado. Confirma que o endereço abre a aplicação antes de imprimir.', printError: 'Não foi possível carregar a carta. Volta à aplicação e tenta novamente.'
  },
};
export const getLanguage = () => 'pt';
export const t = key => messages.pt[key] ?? key;
export function initLanguage() {}
