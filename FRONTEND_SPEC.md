# Especificaciones del frontend — Asistente docente

> Especificación de la fase de diseño y demostración del frontend. La integración posterior sustituyó las simulaciones por la API local. El [README](README.md) describe el comportamiento vigente. Las secciones siguientes conservan los requisitos originales de interacción, diseño y ejecución local.

## 1. Contexto y propósito

Desarrollar el frontend de un asistente de inteligencia artificial orientado a apoyar la labor docente en educación básica y media en Chile, especialmente en establecimientos con conectividad limitada. El sistema permitirá generar material pedagógico y consultar información curricular. Forma parte de un trabajo de título sobre una arquitectura Local-First con modelos de lenguaje locales, RAG y adaptación mediante QLoRA.

Esta etapa comprende exclusivamente el frontend funcional y navegable. Las respuestas, los documentos curriculares y los servicios del sistema se simularán. No se debe implementar el backend, la inferencia, la recuperación RAG ni el entrenamiento del modelo.

## 2. Público objetivo

Docentes con distintos niveles de familiaridad tecnológica que necesitan preparar clases, guías, actividades y evaluaciones, o consultar información curricular. No se presupone que conozcan conceptos técnicos de inteligencia artificial.

## 3. Pantallas y funcionalidades

Los siguientes espacios funcionales deben estar disponibles. Su distribución, navegación y composición visual quedan a criterio del agente; inicio y conversación pueden compartir una misma vista.

### 3.1 Inicio

- Permitir iniciar una consulta libre en lenguaje natural.
- Ofrecer accesos rápidos para planificar clases, crear guías o actividades, diseñar evaluaciones y consultar el currículo.
- Los accesos rápidos deben ayudar a iniciar la solicitud, sin imponer formularios extensos.
- Permitir indicar opcionalmente el curso y la asignatura. Utilizar denominaciones habituales de educación básica y media en Chile.

### 3.2 Conversación

- Enviar solicitudes, visualizar respuestas simuladas y continuar la conversación solicitando cambios.
- Presentar las respuestas con formato legible, incluyendo títulos, listas y tablas cuando corresponda.
- Mostrar estados de generación, permitir detenerla y reintentar ante errores simulados.
- Mostrar fuentes curriculares cuando estén disponibles en la respuesta simulada, identificando el documento y la página o fragmento de referencia. No presentar referencias simuladas como evidencia real.
- Permitir copiar y guardar el contenido generado. Ofrecer una exportación básica a un formato local útil, elegido por el agente.
- Permitir iniciar, consultar, renombrar y eliminar conversaciones anteriores.

### 3.3 Biblioteca curricular

- Visualizar los documentos curriculares disponibles y permitir buscarlos o filtrarlos de forma sencilla.
- Permitir seleccionar archivos PDF locales y simular su incorporación o procesamiento para el futuro RAG.
- Mostrar estados comprensibles de los documentos (por ejemplo, pendiente, procesando, disponible o error) y permitir eliminarlos con confirmación.
- No implementar extracción, embeddings ni indexación reales durante esta etapa.

### 3.4 Mis recursos

- Consultar el material pedagógico guardado desde las conversaciones.
- Abrir, buscar, renombrar, copiar, exportar y eliminar recursos guardados.
- Ofrecer un estado vacío que explique cómo guardar el primer recurso.

### 3.5 Configuración

- Permitir cambiar preferencias básicas de apariencia (modo claro y oscuro).
- Mantener las opciones técnicas avanzadas separadas de la experiencia cotidiana del docente. Si se representan opciones de modelo o RAG, deben ser claramente simuladas y no requieren un panel experimental completo en esta etapa.
- Informar de manera transparente que la versión actual es una demostración del frontend y que la generación y recuperación reales aún no están integradas.

## 4. Experiencia de usuario y dirección visual

- Diseñar una interfaz intuitiva, amigable, simple, visualmente atractiva, moderna y profesional, con identidad propia y apropiada para docentes adultos.
- Priorizar la tarea principal: consultar o generar material pedagógico. Evitar sobrecarga visual, menús excesivos, tarjetas decorativas y opciones técnicas innecesarias.
- Utilizar español claro y coherente en toda la interfaz. Reservar tecnicismos para opciones avanzadas.
- Mantener una jerarquía visual clara, legibilidad, contraste suficiente, navegación consistente, foco visible y controles accesibles mediante teclado.
- Optimizar para computadores de escritorio y portátiles, adaptándose a ventanas de distintos tamaños sin desbordamientos. Utilizar animaciones únicamente cuando aporten a la experiencia.
- Mantener acciones y estados comprensibles, incluyendo carga, errores, ausencia de datos y confirmaciones para acciones destructivas.
- La paleta, tipografía, iconografía, componentes, composición y demás decisiones visuales son libres. Utilizar la skill de diseño frontend instalada para proponer una solución coherente; no copiar literalmente otras aplicaciones.

## 5. Condiciones técnicas y alcance

- Elegir las tecnologías del frontend de acuerdo con el propósito, la facilidad de mantenimiento y el funcionamiento local. No se impone un framework, biblioteca ni estructura de carpetas determinada.
- La aplicación debe poder ejecutarse sin conexión a Internet una vez instaladas sus dependencias. Los recursos necesarios para su ejecución, incluidas fuentes e iconos, deben estar disponibles localmente. No depender de CDN, autenticación remota, telemetría ni servicios en la nube.
- Mantener desacoplada la interfaz de los servicios simulados para facilitar su futura sustitución por una API local, incluyendo la posibilidad de recibir respuestas progresivas (streaming).
- Utilizar datos de demostración identificados como tales y simular las interacciones de forma coherente. Mantener conversaciones, recursos y preferencias entre recargas mediante almacenamiento local apropiado para la demostración.
- Priorizar una implementación ligera, mantenible y reutilizable. Evitar dependencias o abstracciones innecesarias.
- No incorporar registro de usuarios, sincronización en la nube, pagos, gestión escolar, backend real ni un sistema de benchmarking completo. No usar datos personales de estudiantes en la demostración.

## 6. Criterios de aceptación

- Los espacios funcionales definidos están implementados y son navegables.
- Los controles visibles realizan acciones coherentes; no hay botones sin comportamiento definido.
- Es posible completar con datos simulados el flujo de consultar, recibir una respuesta, guardarla y recuperarla posteriormente.
- Es posible incorporar un PDF simulado a la biblioteca, visualizar su estado y eliminarlo.
- Las conversaciones, recursos y preferencias se conservan localmente entre recargas.
- La interfaz presenta estados de carga, error y ausencia de información, y distingue claramente las simulaciones de las capacidades reales.
- La aplicación funciona localmente sin requerir servicios externos durante su ejecución y queda preparada para la futura integración con el backend.
- La interfaz mantiene coherencia visual, accesibilidad básica y buena legibilidad en tamaños habituales de escritorio y portátil.
- El proyecto compila y se ejecuta sin errores. Se incluyen instrucciones breves para instalar dependencias, iniciar la aplicación y realizar la compilación.
- Verificar los flujos principales y documentar cualquier limitación pendiente. No afirmar que una prueba se realizó si no fue ejecutada.
