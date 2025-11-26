// Datos de regiones (Se mantiene igual)
const regiones = [
    { value: 'Colombia', label: 'Colombia (Vista Nacional)' },
    { value: 'Amazonas', label: 'Amazonas' },
    { value: 'Antioquia', label: 'Antioquia' },
    { value: 'Arauca', label: 'Arauca' },
    { value: 'Bogota', label: 'Bogotá' },
    { value: 'Bolivar', label: 'Bolívar' },
    { value: 'Boyaca', label: 'Boyacá' },
    { value: 'Caldas', label: 'Caldas' },
    { value: 'Caqueta', label: 'Caquetá' },
    { value: 'Casanare', label: 'Casanare' },
    { value: 'Cauca', label: 'Cauca' },
    { value: 'Cesar', label: 'Cesar' },
    { value: 'Choco', label: 'Chocó' },
    { value: 'Cordoba', label: 'Córdoba' },
    { value: 'Cundinamarca', label: 'Cundinamarca' },
    { value: 'Guainia', label: 'Guainía' },
    { value: 'Guaviare', label: 'Guaviare' },
    { value: 'Huila', label: 'Huila' },
    { value: 'La_Guajira', label: 'La Guajira' },
    { value: 'Magdalena', label: 'Magdalena' },
    { value: 'Meta', label: 'Meta' },
    { value: 'Narino', label: 'Nariño' },
    { value: 'Norte_de_Santander', label: 'Norte de Santander' },
    { value: 'Putumayo', label: 'Putumayo' },
    { value: 'Quindio', label: 'Quindío' },
    { value: 'Risaralda', label: 'Risaralda' },
    { value: 'San_Andres_y_Providencia', label: 'San Andrés y Providencia' },
    { value: 'Santander', label: 'Santander' },
    { value: 'Sucre', label: 'Sucre' },
    { value: 'Tolima', label: 'Tolima' },
    { value: 'Valle_del_Cauca', label: 'Valle del Cauca' },
    { value: 'Vaupes', label: 'Vaupés' },
    { value: 'Vichada', label: 'Vichada' }
];

// Variables globales
let selectedRegion = 'Colombia';
let isProcessing = false;

// Elementos del DOM (Actualizado para incluir los nuevos IDs)
const regionSelect = document.getElementById('regionSelect');
const visualizeBtn = document.getElementById('visualizeBtn');
const btnText = document.getElementById('btnText');
const activeFilter = document.getElementById('activeFilter');
const consolePreview = document.getElementById('consolePreview');
const placeholder = document.getElementById('placeholder');
const loadingPanel = document.getElementById('loadingPanel');
const resultPanel = document.getElementById('resultPanel');
const logs = document.getElementById('logs');
const progressBar = document.getElementById('progressBar');
const mapImage = document.getElementById('mapImage');
const mapCaption = document.getElementById('mapCaption');
const precipitationBars = document.getElementById('precipitation-bars');

// Elementos de la nueva funcionalidad
const startAnalysisBtn = document.getElementById('startAnalysisBtn'); 
const interactiveVisualizer = document.querySelector('.bg-gray-50'); 
const downloadMapBtn = document.getElementById('downloadMapBtn'); 

// --- ELEMENTOS DEL HEADER ---
const visorBtn = document.getElementById('visorBtn');
const fullscreenBtn = document.getElementById('fullscreenBtn');
// ----------------------------

// --- ELEMENTOS DEL NUEVO VISOR ---
const codePanel = document.getElementById('codePanel');
const controlPanel = document.getElementById('controlPanel');
const closeCodePanelBtn = document.getElementById('closeCodePanelBtn');
// ----------------------------------


// Función para agregar logs a la consola de simulación
function addLog(text, type) {
    const logLine = document.createElement('div');
    logLine.className = 'animate-fadeIn log-' + type;
    logLine.textContent = text;
    logs.appendChild(logLine);
    logs.scrollTop = logs.scrollHeight;
}

// Inicialización
document.addEventListener('DOMContentLoaded', function() {
    // Generar barras de precipitación
    const heights = [30, 45, 35, 60, 50, 80, 100, 70];
    heights.forEach(height => {
        const bar = document.createElement('div');
        bar.className = 'flex-1 precipitation-bar';
        bar.style.height = `${height}%`; 
        precipitationBars.appendChild(bar);
    });

    // Event listeners
    regionSelect.addEventListener('change', handleRegionChange);
    visualizeBtn.addEventListener('click', handleVisualize);
    startAnalysisBtn.addEventListener('click', handleStartAnalysis);
    downloadMapBtn.addEventListener('click', handleDownloadMap);

    // --- NUEVOS EVENT LISTENERS PARA EL VISOR ---
    visorBtn.addEventListener('click', handleVisorClick);
    fullscreenBtn.addEventListener('click', toggleFullScreen);
    closeCodePanelBtn.addEventListener('click', closeCodePanel); 
    // ---------------------------------------------
});

// Función para cambiar región
function handleRegionChange() {
    selectedRegion = regionSelect.value;
    const selectedLabel = regiones.find(r => r.value === selectedRegion)?.label || selectedRegion;
    activeFilter.textContent = selectedLabel;
    consolePreview.textContent = `R: ${selectedLabel}`; 
}

// Función principal de visualización
function handleVisualize() {
    if (isProcessing) return;
    
    // Si el visor de código está abierto, lo cierra para mostrar el proceso
    if (codePanel.style.display !== 'none') {
        closeCodePanel();
    }
    
    isProcessing = true;
    const selectedLabel = regiones.find(r => r.value === selectedRegion)?.label || selectedRegion;
    
    // Actualizar UI
    visualizeBtn.disabled = true;
    btnText.textContent = `Procesando ${selectedLabel}...`; 
    
    // Ocultar placeholder y resultado, mostrar loading
    placeholder.style.display = 'none';
    resultPanel.style.display = 'none';
    loadingPanel.style.display = 'block';
    
    // Limpiar logs previos
    logs.innerHTML = '';
    progressBar.style.width = '0%';
    
    // Pasos de simulación (Actualizados a la lógica CHELSA y Fisher)
    const simulationSteps = [
        { time: 500, text: '> R::request_geodata("CHELSA", var="clim")', type: 'info', progress: 10 },
        { time: 1000, text: `> Running: terra::crop(dataset, ${selectedRegion})`, type: 'info', progress: 30 },
        { time: 2000, text: '> Calculating bi_class (T/P) [style="fisher", dim=3]...', type: 'warn', progress: 55 },
        { time: 3000, text: '> Plotting ggplot2 map_base (Paleta DkBlue)...', type: 'warn', progress: 75 },
        { time: 3500, text: `> ggsave(file="img/${selectedRegion}.png", dpi=600)`, type: 'success', progress: 95 },
        { time: 4000, text: '> Process finished successfully. Showing map.', type: 'success', progress: 100 }
    ];
    
    // Ejecutar simulación
    executeSimulation(simulationSteps, 0, 0);
}

// Función recursiva para ejecutar la simulación
function executeSimulation(steps, stepIndex, prevTime) {
    if (stepIndex < steps.length) {
        const step = steps[stepIndex];
        const delay = step.time - prevTime;
        
        setTimeout(() => {
            addLog(step.text, step.type);
            progressBar.style.width = `${step.progress}%`; 
            executeSimulation(steps, stepIndex + 1, step.time);
        }, delay);
    } else {
        setTimeout(() => {
            showResult();
        }, 500);
    }
}

// Mostrar resultado final
function showResult() {
    const selectedLabel = regiones.find(r => r.value === selectedRegion)?.label || selectedRegion;
    const fileName = `ClimaScope_${selectedRegion}.png`; 
    const filePath = `img/${selectedRegion}.png`; 

    // Ocultar loading, mostrar resultado
    loadingPanel.style.display = 'none';
    resultPanel.style.display = 'block';
    
    // Configurar imagen
    mapImage.src = filePath; 
    mapImage.alt = `Mapa Climático Bivariado de ${selectedLabel}`; 
    mapCaption.textContent = `Mapa bivariado de ${selectedLabel}`; 
    
    // Configurar el botón de descarga
    downloadMapBtn.href = filePath;
    downloadMapBtn.download = fileName;

    // Manejo de error de imagen: si la imagen no existe, usar el placeholder
    mapImage.onerror = function() {
        this.src = 'data:image/svg+xml,%3Csvg xmlns="http://www.w3.org/2000/svg" width="400" height="300"%3E%3Crect fill="%23f3f4f6" width="400" height="300"/%3E%3Ctext fill="%239ca3af" font-family="sans-serif" font-size="18" x="50%25" y="50%25" text-anchor="middle" dominant-baseline="middle"%3EImagen no disponible%3C/text%3E%3C/svg%3E';
        downloadMapBtn.setAttribute('disabled', 'true');
        downloadMapBtn.textContent = 'Imagen no disponible';
        downloadMapBtn.classList.remove('bg-blue-600', 'hover:bg-blue-700');
        downloadMapBtn.classList.add('bg-gray-400', 'cursor-not-allowed');
    };
    
    // Restaurar estilos y funcionalidad si la imagen carga 
    mapImage.onload = function() {
        downloadMapBtn.removeAttribute('disabled');
        downloadMapBtn.innerHTML = '<span>⬇</span>Descargar Mapa';
        downloadMapBtn.classList.add('bg-blue-600', 'hover:bg-blue-700');
        downloadMapBtn.classList.remove('bg-gray-400', 'cursor-not-allowed');
    };
    
    // Restaurar botón de visualización
    isProcessing = false;
    visualizeBtn.disabled = false;
    btnText.textContent = 'Visualizar Mapa';
}


/**
 * Maneja el click en el botón 'Iniciar Análisis'.
 * Hace scroll suavemente hasta la sección de visualización.
 */
function handleStartAnalysis() {
    interactiveVisualizer.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

/**
 * Maneja el click en el botón 'Descargar Mapa'.
 * Inicia una simulación en la consola y luego dispara la descarga real.
 */
function handleDownloadMap(event) {
    event.preventDefault(); 

    if (isProcessing || event.currentTarget.hasAttribute('disabled')) return;

    // 1. Obtener la ruta de descarga
    const filePath = event.currentTarget.href; 
    const fileName = event.currentTarget.download; 

    // 2. Bloquear la UI y preparar la consola para la simulación de descarga
    isProcessing = true;
    resultPanel.style.display = 'none';
    loadingPanel.style.display = 'block'; 
    logs.innerHTML = '';
    progressBar.style.width = '0%';
    visualizeBtn.disabled = true; 

    addLog(`> R::request_file_export(file="${fileName}")`, 'info');
    
    // Simulación de pasos de descarga
    setTimeout(() => {
        addLog('> Compressing image data (PNG format) at 600 dpi...', 'warn');
        progressBar.style.width = '50%';
    }, 1000);
    
    setTimeout(() => {
        addLog('> Download initiated successfully.', 'success');
        progressBar.style.width = '100%';
        
        // 3. Disparar la descarga real
        const link = document.createElement('a');
        link.href = filePath;
        link.download = fileName; 
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        
        // 4. Regresar al estado de Resultado
        setTimeout(() => {
            isProcessing = false;
            loadingPanel.style.display = 'none';
            resultPanel.style.display = 'block';
            visualizeBtn.disabled = false;
        }, 1500);

    }, 2000);
}


// --- LÓGICA DEL VISOR ---

/**
 * Muestra el panel de código R y oculta el panel de controles.
 */
function handleVisorClick() {
    // 1. Scroll suave a la sección
    interactiveVisualizer.scrollIntoView({ behavior: 'smooth', block: 'start' });

    // 2. Si hay un proceso activo, no hacer nada más
    if (isProcessing) {
        return;
    }

    // 3. Ocultar los paneles de visualización y mostrar el de código
    placeholder.style.display = 'none';
    resultPanel.style.display = 'none';
    loadingPanel.style.display = 'none';
    
    // 4. Mostrar el panel de código y ocultar los controles
    codePanel.style.display = 'block';
    controlPanel.style.display = 'none';

    // 5. Cambiar el texto del botón Visor para indicar que está activo
    visorBtn.textContent = '🛠️ Código R';
    visorBtn.classList.add('font-bold', 'text-cyan-200');
}

/**
 * Cierra el panel de código R y vuelve a mostrar el visualizador interactivo.
 */
function closeCodePanel() {
    // 1. Ocultar el panel de código y mostrar el de controles
    codePanel.style.display = 'none';
    controlPanel.style.display = 'block';

    // 2. Mostrar el estado visualizador que corresponda (Resultado o PlaceHolder)
    if (resultPanel.style.display === 'block') {
        resultPanel.style.display = 'block';
    } else {
        placeholder.style.display = 'block';
    }
    
    // 3. Restaurar el botón Visor
    visorBtn.textContent = '⚙️ Visor';
    visorBtn.classList.remove('font-bold', 'text-cyan-200');
}

/**
 * Activa/Desactiva el modo de pantalla completa para el documento.
 */
function toggleFullScreen() {
    if (!document.fullscreenElement) {
        document.documentElement.requestFullscreen().catch(err => {
            console.error(`Error al intentar la pantalla completa: ${err.message}`);
        });
    } else {
        document.exitFullscreen();
    }
}