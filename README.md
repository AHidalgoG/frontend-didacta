# Didacta · Tu asistente de preparación docente

Cuaderno de preparación de clases para docentes de educación básica y media en Chile. Permite consultar, revisar respuestas por etapas, guardar materiales y recuperarlos en el mismo navegador. La demostración incluye dos conversaciones de ejemplo y tres documentos curriculares ficticios.

## Ejecutar en este equipo

Se verificó con Node.js 24 y npm en Windows. Desde la carpeta que contiene `package.json`:

```sh
npm ci
npm run dev
```

Abre [la aplicación local](http://127.0.0.1:5173/). Mantén la terminal abierta mientras trabajas. El servidor de desarrollo recompila el código al solicitar la página. Recarga el navegador después de editar. Para detener el servidor, pulsa Ctrl+C.

La instalación inicial necesita acceso al registro de npm o una caché que contenga las dependencias. Una vez instaladas, el desarrollo, las pruebas, la compilación y la ejecución funcionan en el equipo. El proyecto incluye las fuentes, los iconos y la ilustración. En PowerShell también puedes usar `npm.cmd` si el sistema restringe los scripts de PowerShell.

## Compilar y abrir la versión de producción

```sh
npm run build
npm run preview
```

Abre [la versión compilada](http://127.0.0.1:4173/). La primera orden comprueba los tipos y genera la aplicación estática en `dist/`. La segunda la sirve con Vite, en la interfaz de red local del equipo. Si el puerto está ocupado, usa la dirección que indique la terminal. También puedes servir `dist/` en la raíz de otro servidor HTTP estático local.

Para retomar tu cuaderno, vuelve a la misma dirección, puerto y perfil del navegador. Desarrollo y producción usan puertos distintos y cada uno mantiene sus propios datos.

## Recorrido de la demostración

1. En **Espacio de trabajo**, escribe una solicitud o elige uno de los cuatro puntos de partida. El curso y la asignatura son opcionales. Envía con el botón o con Ctrl+Enter, o Cmd+Enter en macOS.
2. Prueba «Planifica una clase sobre fracciones equivalentes en 20 minutos». Después pide «Redúcela a 15 minutos». Puedes detener una respuesta en curso. Escribe «Simular error» para probar el reintento de forma reproducible.
3. Guarda una versión con **Guardar en Mis recursos**. Podrás buscarla, renombrarla, copiarla o descargarla aunque elimines la conversación original. El HTML exportado conserva las listas y tablas, abre directamente desde el disco y se puede imprimir desde el navegador.
4. En **Biblioteca curricular**, incorpora un PDF local. Su estado pasa de pendiente a procesando y luego a disponible. Un archivo con extensión PDF de cero bytes permite probar el error. Busca por nombre, filtra por estado o elimina un documento con confirmación.
5. En **Configuración**, cambia entre los modos claro y oscuro. Recarga la página para comprobar que se conserva la preferencia.

## Organización

| Ubicación | Responsabilidad |
|---|---|
| `src/App.tsx` | Navegación, actualizaciones del cuaderno y ciclo de las solicitudes. |
| `src/components/` | Vistas de trabajo, colecciones, preferencias y controles compartidos. |
| `src/model.ts` | Tipos de conversación, material, bloques de respuesta y documentos. |
| `src/services/demo.ts` | Datos ficticios, generación progresiva y procesamiento simulado de documentos. |
| `src/services/storage.ts` | Carga y persistencia local. Recuperación de respuestas interrumpidas al recargar. |
| `src/services/export.ts` | Representaciones de texto y HTML autónomo. |
| `src/style.css` y `public/` | Temas, adaptación a distintos anchos, ilustración y fuentes locales. |

La interfaz usa React y TypeScript. La generación expone un iterador asíncrono de materiales parciales y admite cancelación con `AbortSignal`. El procesamiento documental entrega cambios de estado mediante otro iterador. Una futura API local puede conservar estos contratos y sustituir los servicios simulados. La compilación usa esbuild directamente y la vista previa utiliza Vite. Esta decisión permite compilar en entornos de Windows que restringen la comunicación entre procesos auxiliares.

## Pruebas y resultados

```sh
npm test
```

Las siete pruebas incluidas comprueban el reparto de tiempos, la referencia curricular ficticia, la cancelación, el reintento, los estados del PDF, la recuperación de datos al recargar y el contenido de la copia y la exportación. Las siete pasaron.

También se verificaron los siguientes recorridos durante la implementación.

- **Compilación y entrega local.** Pasaron la comprobación estricta de TypeScript y la compilación de producción. Se obtuvieron el HTML, JavaScript, CSS, ilustración, marca y las dos fuentes desde el servidor local. Se verificó también el servidor de desarrollo.
- **Interacciones.** Se montaron los componentes de React en un DOM de prueba y se recorrieron los accesos rápidos, el contexto opcional, el envío y ajuste, la copia, el guardado, la descarga, el historial, las búsquedas, el renombrado, las confirmaciones, los estados de PDF y el modo oscuro. Se comprobó que una versión guardada sobrevive a la eliminación de la conversación.
- **Funcionamiento sin Internet.** Se instalaron las dependencias desde una caché local. El paquete de producción renderizó las cinco vistas en un DOM de prueba con las APIs de red bloqueadas. El acceso HTTP a los archivos de la aplicación usó exclusivamente la interfaz de loopback.
- **Revisión visual pendiente.** Se inspeccionó la ilustración. El navegador integrado estaba desconectado y el entorno impidió iniciar Chromium. Quedan pendientes la inspección de las pantallas renderizadas en navegador, la navegación completa por teclado, el cuadro de descarga nativo y la revisión con lector de pantalla.

En el entorno restringido de verificación, npm tampoco pudo iniciar la validación auxiliar de esbuild durante la instalación. Con los paquetes y el binario de la plataforma disponibles en la caché, `npm ci --offline --ignore-scripts` permitió verificar una instalación limpia. En un equipo de desarrollo habitual utiliza `npm ci`.

## Límites de esta versión

Las respuestas usan plantillas y ejemplos. Los ajustes de tema, duración o tipo de actividad son simulados. Las referencias curriculares se identifican como ficticias. La biblioteca conserva el nombre, el tamaño y el estado del archivo seleccionado. El contenido del PDF permanece en el equipo y esta etapa no lo interpreta.

El cuaderno utiliza `localStorage` del navegador y está pensado para trabajar en una pestaña. Al borrar los datos del sitio se pierde el cuaderno local. La aplicación avisa si el navegador impide guardar cambios. La descarga en HTML permite conservar materiales fuera de ese almacenamiento.

Las fuentes Source Sans 3 y Source Serif 4 se distribuyen bajo SIL Open Font License 1.1. La licencia y los créditos se encuentran en `public/fonts/OFL.txt`.

