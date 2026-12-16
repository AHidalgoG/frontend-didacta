# Didacta · Tu asistente de preparación docente

Didacta permite preparar clases, crear guías y evaluaciones, y consultar documentos curriculares de educación básica y media en Chile. El cuaderno se ejecuta en el equipo con React, FastAPI, Ollama, SQLite, E5 y FAISS.

## Instalar y abrir el cuaderno

Necesitas Node.js 24 con npm, Python 3.13 de 64 bits, Ollama y los artefactos locales indicados en el [README del backend](../backend-didacta/README.md). Mantén ambas carpetas hermanas. Prepara Ollama y el backend con las instrucciones de ese README. Desde esta carpeta, instala y compila la interfaz:

```powershell
npm.cmd ci
npm.cmd run build
```

Después, desde `backend-didacta`, activa el entorno Python y ejecuta `python -m app`. Abre [el cuaderno local](http://127.0.0.1:8000/). FastAPI sirve el paquete de `frontend-didacta/dist` y la API bajo la misma dirección. Si el backend estaba iniciado antes de la primera compilación, reinícialo para que monte la interfaz.

La instalación inicial y la preparación de modelos requieren acceso a los archivos, desde Internet, caché o un medio local. Con esos archivos preparados, el cuaderno, el modelo generativo, el índice y las fuentes tipográficas funcionan sin conexión a Internet. Mantén disponible la interfaz de loopback.

### Desarrollo

Con la API local iniciada en el puerto 8000, ejecuta `npm.cmd run dev` y abre [el servidor de desarrollo](http://127.0.0.1:5173/). Para previsualizar la compilación, ejecuta `npm.cmd run build` y `npm.cmd run preview`, y abre [la vista previa](http://127.0.0.1:4173/). Las tres direcciones usan el mismo cuaderno SQLite si apuntan a la misma API. El servidor de desarrollo y la vista previa están configurados para el puerto 8000 de la API. Para otro puerto, usa la interfaz servida directamente por FastAPI.

## Usar Didacta

1. En **Biblioteca curricular**, incorpora un PDF con capa de texto. Espera el estado **Disponible**. El detalle del documento muestra los errores de procesamiento y el aviso de carga identifica los archivos rechazados.
2. En **Espacio de trabajo**, escribe una consulta o parte de una plantilla. Curso y asignatura son opcionales. Envía con el botón o con Ctrl+Enter, o Cmd+Enter en macOS.
3. Lee la respuesta conforme se genera. **Detener** solicita la cancelación a Ollama y conserva el texto recibido. **Reintentar** vuelve a generar el último turno interrumpido. Cuando el modelo recibió pasajes curriculares, la interfaz muestra el PDF, la página física, el número de fragmento y el texto recuperado.
4. En **Mis recursos**, abre, renombra, copia o descarga los materiales guardados. El HTML descargado se puede abrir e imprimir desde el disco. El recurso conserva su contenido y sus fuentes si se elimina la conversación o el PDF original.
5. En **Configuración**, cambia el tema y revisa la disponibilidad del modelo y de la biblioteca. El tema se conserva junto con las conversaciones, los recursos y los documentos en el almacenamiento del backend.

Didacta usa SQLite como fuente de datos del cuaderno. Los datos de la demostración anterior guardados en `localStorage` quedan en su navegador original y no se incorporan a la base real. El backend admite una sola generación o indexación pesada a la vez. Para consultar documentos escaneados, incorpora una versión con capa de texto. El formato de respuesta admite títulos, párrafos, listas, tablas, código y énfasis.

## Pruebas

```powershell
npm.cmd test
npm.cmd run build
```

Las pruebas del cliente cubren NDJSON incremental, interrupciones del flujo, selección del intento vigente, Markdown y exportación HTML. La prueba integral optativa usa el mismo cliente HTTP que la interfaz, verifica los archivos compilados y recorre carga e indexación, Ollama, cancelación y reintento, historial, guardado, tema y exportación. Para ejecutarla, inicia una instancia de prueba en loopback con datos temporales y con Qwen3 y RAG preparados. En Windows puedes generar el PDF de prueba desde la carpeta del backend con el entorno Python del proyecto:

```powershell
python -c "from pathlib import Path; from tests.test_ollama_real import pdf_prueba; Path('.didacta-local').mkdir(exist_ok=True); Path('.didacta-local/prueba-integracion.pdf').write_bytes(pdf_prueba())"
```

Desde la carpeta del frontend, apunta al puerto real de esa instancia y al archivo generado:

```powershell
$env:DIDACTA_URL_PRUEBA = 'http://127.0.0.1:8000'
$env:DIDACTA_PDF_PRUEBA = (Resolve-Path '../backend-didacta/.didacta-local/prueba-integracion.pdf').Path
npm.cmd test
```

La prueba solicita un PDF, una conversación y un recurso propios y los elimina al terminar. Si se interrumpe la ejecución, esos registros pueden quedar en la instancia de prueba.

### Verificación de esta entrega

Pasó el recorrido integral con Qwen3-4B en Ollama 0.40.22, E5, FAISS y SQLite reales. El cliente HTTP recibió una respuesta de 130 deltas con cinco pasajes del PDF y verificó la cancelación, el reintento del mismo turno y la persistencia del recurso tras borrar la conversación y el documento. También se obtuvieron por HTTP los scripts, estilos, imágenes y fuentes del paquete compilado.

Las conexiones de los procesos Python y las solicitudes del cliente bajo prueba se limitaron a loopback. Ollama se ejecutó con la nube desactivada y los proxies externos dirigidos a un puerto local sin servicio. El navegador integrado no estuvo disponible y Windows impidió iniciar Chromium en el entorno de ejecución. Quedó pendiente comprobar en un navegador la navegación, el renderizado visual y la descarga nativa. La prueba examinó el HTML exportado directamente.

## Código y recursos

| Ubicación | Responsabilidad |
|---|---|
| `src/App.tsx` y `src/components/` | Navegación, vistas, presentación y acciones. |
| `src/services/api.ts` | Cliente HTTP, eventos NDJSON y adaptación de datos. |
| `src/services/notebook.ts` | Estado del cuaderno, operaciones y actualización de la biblioteca. |
| `src/services/material.ts` y `src/services/export.ts` | Presentación de Markdown y copia y descarga local. |
| `public/` | Ilustración, marca y fuentes incluidas. |

Las fuentes Source Sans 3 y Source Serif 4 se distribuyen bajo SIL Open Font License 1.1. Consulta `public/fonts/OFL.txt`.
