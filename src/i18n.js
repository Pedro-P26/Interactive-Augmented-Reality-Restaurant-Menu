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
    alsoContains: 'Leva também:', rotateUp: 'Rodar para cima', rotateDown: 'Rodar para baixo', sound: 'Som', photoShort: 'Foto', listenShort: 'Ouvir', stopShort: 'Parar',
    markerLost: 'Marcador perdido. Aponta de novo para a carta', statusRotate: 'A rodar o prato', statusReset: 'Vista reposta',
    statusZoom: percent => `Tamanho: ${percent}%`, statusZoomMin: percent => `Tamanho mínimo: ${percent}%`, statusZoomMax: percent => `Tamanho máximo: ${percent}%`,
    statusLoading: name => `A carregar ${name}…`, statusReady: name => `${name}: pronto a explorar`,
    panelOpen: 'Ingredientes abertos. Toca numa etiqueta', panelClosed: 'Ingredientes fechados',
    capturing: 'A captar…', photoTitle: 'A tua fotografia', photoAlt: name => `Fotografia de ${name} em realidade aumentada`, save: 'Guardar', closeShort: 'Fechar', saving: 'A guardar…',
    photoSaved: 'Fotografia guardada na galeria', photoShared: 'Fotografia enviada para a opção escolhida', photoDownloading: 'Download iniciado. Vê a pasta Transferências', photoCancelled: 'A fotografia não foi guardada', photoSaveError: 'Não foi possível guardar a fotografia. Tenta novamente.',
    narrating: 'A ler a descrição', narrationStopped: 'Narração parada', narrationError: 'A leitura em voz alta não está disponível neste dispositivo.', soundOn: 'Som ligado', soundOff: 'Som desligado',
    onMenu: 'Na carta', select: 'Seleciona uma opção', products: 'Produtos desta categoria', footer: 'Projeto académico · Carta demonstrativa', about: 'Sobre a carta',
    ar: 'Ementa em realidade aumentada', back: 'Voltar à ementa', connecting: 'A ligar a câmara…', guide: 'Aponta para o marcador da carta', guideText: 'Mantém a carta bem iluminada e o quadrado inteiro visível.', markerAlt: 'Exemplo do marcador Hiro que deves enquadrar',
    photo: 'Tirar fotografia AR', arGesture: 'Desliza em qualquer direção para rodar · Dois dedos para ampliar', arChoices: 'Escolher produto em AR', close: 'Fechar janela', noScript: 'Ativa o JavaScript para explorar a ementa e os modelos 3D.',
    choices: n => `${n} escolhas à tua espera`, of: 'de', loadingModel: 'A carregar o produto…', modelError: 'O modelo não carregou.', previewError: 'O modelo 3D não carregou. Podes continuar a consultar os ingredientes.',
    discover: 'À DESCOBERTA DO SABOR', listen: '▷ Ouvir descrição', stop: '■ Parar descrição',
    helpTitle: 'Uma nova perspetiva à mesa.', steps: [
      ['Escolhe o que te apetece.', 'Percorre os pratos, as bebidas e as sobremesas. Arrasta o modelo ou usa os controlos para o observar.'],
      ['Descobre os ingredientes.', 'Abre os detalhes de cada produto. Podes também ouvir a descrição, quando o navegador o permitir.'],
      ['Leva a experiência para a mesa.', 'Toca em “Ver na minha mesa”, permite o acesso à câmara e aponta para o marcador quadrado Hiro na carta.']],
    openCard: 'Abrir carta com marcador ↗', markerHelp: 'A carta pode estar impressa ou aberta noutro ecrã. Mantém o marcador inteiro visível e evita reflexos.',
    aboutText: 'Restaurante fictício criado para este projeto académico. Os produtos, receitas e preços são demonstrativos.', aboutTech: 'A carta utiliza A-Frame e AR.js para apresentar os modelos 3D e a realidade aumentada. As proporções apresentadas são ilustrativas.',
    found: 'Marcador encontrado', searching: 'À procura do marcador', photoError: 'Não foi possível captar a fotografia. Verifica se o marcador está visível.',
    cameraUnavailable: 'CÂMARA INDISPONÍVEL', cameraTitle: 'Vamos resolver isto.', continue: 'Continuar a explorar', cameraDenied: 'Não foi possível aceder à câmara. Permite o acesso nas definições do navegador e volta a tentar.',
    cameraTimeout: 'A câmara não respondeu. Verifica a autorização de acesso e se está a ser utilizada por outra aplicação.',
    cameraNative: 'Este dispositivo não disponibiliza a câmara à experiência AR. Verifica a permissão de câmara e atualiza o Android System WebView.',
    cameraHttps: 'Para usar a câmara no telemóvel, abre a aplicação num endereço HTTPS e num navegador com suporte de câmara. Um endereço HTTP da rede local não permite esta função.',
    printTitle: 'Carta e marcador AR', printSubtitle: 'CARTA DIGITAL · EXPERIÊNCIA EM REALIDADE AUMENTADA', backMenu: 'Voltar à ementa', qrLink: 'Ligação para abrir a aplicação', updateQr: 'Atualizar QR', print: 'Imprimir carta', preparing: 'A preparar a carta…', markerHere: 'APONTAR A CÂMARA AQUI', printHeading: 'A tua ementa, em outra dimensão.',
    printSteps: ['Abre a app Cantinho do Pedro ou lê o QR após a instalação.', 'Escolhe um produto e toca em “Ver na minha mesa”.', 'Aponta para o marcador quadrado ao lado.'],
    printFooter: 'Recriação académica sem ligação oficial ao restaurante · Preços e receitas demonstrativos · Consulta os ingredientes na aplicação.',
    qrMissing: 'Introduz o endereço HTTPS onde publicaste a aplicação. O marcador já pode ser impresso.', qrAvailable: 'QR disponível após definir o endereço da aplicação.', qrApp: 'Este QR abre a app Android instalada. A instalação do APK é necessária antes de o utilizar.', qrUpdated: 'QR atualizado. Confirma que o endereço abre a aplicação antes de imprimir.', printError: 'Não foi possível carregar a carta. Volta à aplicação e tenta novamente.'
  },
  en: {
    title: 'Cantinho do Pedro - Digital menu', description: 'Explore the Cantinho do Pedro menu in 3D and augmented reality.',
    home: 'Cantinho do Pedro, home', navigation: 'Main navigation', house: 'HOUSE MENU', help: 'How it works', ourMenu: 'Our menu',
    heading: 'At the table with Pedro', intro: 'Dishes, drinks and desserts. Choose an item to explore it in 3D.', motto: 'FROM THE FIRST BITE',
    interactive: 'Interactive menu', categories: 'Menu categories', skip: 'Skip to menu', error: 'The menu could not be opened.', retry: 'Try again', connection: 'Check the connection and try again.',
    preview: '3D product preview', explore: 'EXPLORE IN 3D', loadingDish: 'Preparing your dish…', controls: '3D model controls',
    rotateLeft: 'Rotate left', rotateRight: 'Rotate right', zoomOut: 'Zoom out', zoomIn: 'Zoom in', reset: 'Reset view',
    gesturePreview: 'Drag to rotate · Use + and − to zoom', ingredients: 'Ingredients', ingredientsLink: 'See ingredients',
    viewAR: 'View at my table', cameraHint: 'Enable the camera and point it at the marker on the menu.', previous: 'Previous', next: 'Next', previousLabel: 'Previous product', nextLabel: 'Next product',
    alsoContains: 'Also contains:', rotateUp: 'Rotate up', rotateDown: 'Rotate down', sound: 'Sound', photoShort: 'Photo', listenShort: 'Listen', stopShort: 'Stop',
    markerLost: 'Marker lost. Point at the menu again', statusRotate: 'Rotating the dish', statusReset: 'View reset',
    statusZoom: percent => `Size: ${percent}%`, statusZoomMin: percent => `Minimum size: ${percent}%`, statusZoomMax: percent => `Maximum size: ${percent}%`,
    statusLoading: name => `Loading ${name}…`, statusReady: name => `${name}: ready to explore`,
    panelOpen: 'Ingredients open. Tap a label', panelClosed: 'Ingredients closed',
    capturing: 'Taking photo…', photoTitle: 'Your photo', photoAlt: name => `Photo of ${name} in augmented reality`, save: 'Save', closeShort: 'Close', saving: 'Saving…',
    photoSaved: 'Photo saved to the gallery', photoShared: 'Photo sent to the option you chose', photoDownloading: 'Download started. Check your Downloads folder', photoCancelled: 'The photo was not saved', photoSaveError: 'The photo could not be saved. Try again.',
    narrating: 'Reading the description', narrationStopped: 'Narration stopped', narrationError: 'Reading aloud is not available on this device.', soundOn: 'Sound on', soundOff: 'Sound off',
    onMenu: 'On the menu', select: 'Select an item', products: 'Products in this category', footer: 'Academic project · Sample menu', about: 'About the menu',
    ar: 'Augmented reality menu', back: 'Back to menu', connecting: 'Starting camera…', guide: 'Point at the menu marker', guideText: 'Keep the menu well lit and the entire square visible.', markerAlt: 'Example of the Hiro marker to frame',
    photo: 'Take AR photo', arGesture: 'Swipe in any direction to rotate · Two fingers to zoom', arChoices: 'Choose a product in AR', close: 'Close dialog', noScript: 'Enable JavaScript to explore the menu and 3D models.',
    choices: n => `${n} items to explore`, of: 'of', loadingModel: 'Loading product…', modelError: 'The model could not be loaded.', previewError: 'The 3D model could not be loaded. You can still view the ingredients.',
    discover: 'DISCOVER THE FLAVOUR', listen: '▷ Listen to description', stop: '■ Stop description',
    helpTitle: 'A new perspective at the table.', steps: [
      ['Choose an item.', 'Browse dishes, drinks and desserts. Drag the model or use the controls to look around it.'],
      ['Discover the ingredients.', 'Open the details of each product. You can also listen to the description if your browser supports it.'],
      ['Bring it to the table.', 'Tap “View at my table”, allow camera access and point at the square Hiro marker on the menu.']],
    openCard: 'Open menu with marker ↗', markerHelp: 'The menu can be printed or displayed on another screen. Keep the whole marker visible and avoid reflections.',
    aboutText: 'A fictional restaurant created for this academic project. Products, recipes and prices are for demonstration.', aboutTech: 'The menu uses A-Frame and AR.js to display 3D models and augmented reality. The proportions shown are illustrative.',
    found: 'Marker found', searching: 'Searching for marker', photoError: 'The photo could not be captured. Check that the marker is visible.',
    cameraUnavailable: 'CAMERA UNAVAILABLE', cameraTitle: 'Let’s resolve this.', continue: 'Continue exploring', cameraDenied: 'Camera access failed. Allow access in your browser settings and try again.',
    cameraTimeout: 'The camera did not respond. Check its permission and whether another application is using it.',
    cameraNative: 'This device does not provide camera access to AR. Check camera permission and update Android System WebView.',
    cameraHttps: 'To use the camera on a phone, open the application over HTTPS in a browser with camera support. A local network HTTP address does not allow this feature.',
    printTitle: 'Menu and AR marker', printSubtitle: 'DIGITAL MENU · AUGMENTED REALITY EXPERIENCE', backMenu: 'Back to menu', qrLink: 'Link to open the application', updateQr: 'Update QR', print: 'Print menu', preparing: 'Preparing menu…', markerHere: 'POINT CAMERA HERE', printHeading: 'Your menu, in another dimension.',
    printSteps: ['Open the Cantinho do Pedro app or scan the QR after installation.', 'Choose a product and tap “View at my table”.', 'Point at the square marker beside this text.'],
    printFooter: 'Academic recreation with no official restaurant affiliation · Sample prices and recipes · View ingredients in the application.',
    qrMissing: 'Enter the HTTPS address where the application is published. The marker can already be printed.', qrAvailable: 'QR available after setting the application address.', qrApp: 'This QR opens the installed Android app. Install the APK first.', qrUpdated: 'QR updated. Check that the address opens the application before printing.', printError: 'The menu could not be loaded. Return to the application and try again.'
  }
};

let language = 'pt';
try { if (localStorage.getItem('cantinho-language') === 'en') language = 'en'; } catch {}
export const getLanguage = () => language;
export const t = key => messages[language][key] ?? messages.pt[key] ?? key;
export function applyLanguage() {
  document.documentElement.lang = language === 'pt' ? 'pt-PT' : 'en';
  document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll('[data-i18n-attr]').forEach(el => {
    for (const entry of el.dataset.i18nAttr.split(';')) {
      const [attr, key] = entry.split(':'); el.setAttribute(attr, t(key));
    }
  });
  document.querySelectorAll('[data-language]').forEach(el => { el.value = language; });
  const actions = { 'rotate-left': 'rotateLeft', 'rotate-right': 'rotateRight', 'rotate-up': 'rotateUp', 'rotate-down': 'rotateDown', 'zoom-out': 'zoomOut', 'zoom-in': 'zoomIn', reset: 'reset', previous: 'previousLabel', next: 'nextLabel' };
  document.querySelectorAll('[data-action]').forEach(el => {
    if (actions[el.dataset.action]) el.setAttribute('aria-label', t(actions[el.dataset.action]));
  });
  document.title = document.body.classList.contains('print-page') ? `Cantinho do Pedro - ${t('printTitle')}` : t('title');
}
export function initLanguage() {
  document.querySelectorAll('[data-language]').forEach(el => el.addEventListener('change', () => {
    language = el.value === 'en' ? 'en' : 'pt';
    try { localStorage.setItem('cantinho-language', language); } catch {}
    applyLanguage();
    window.dispatchEvent(new Event('menulanguagechange'));
  }));
  window.addEventListener('storage', event => {
    if (event.key !== 'cantinho-language') return;
    const next = event.newValue === 'en' ? 'en' : 'pt';
    if (next === language) return;
    language = next; applyLanguage(); window.dispatchEvent(new Event('menulanguagechange'));
  });
  applyLanguage();
}
