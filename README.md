# ADVAN

Tienda de pádel con Firebase Authentication, Cloud Firestore y Cloud Storage.

- Web: https://pricweb.github.io/ADVAN/
- Código: https://github.com/PRICweb/ADVAN
- Proyecto: advan-975bb. Firestore: nam5. Storage: US-EAST1.

## Administración

El logo abre el acceso por email y contraseña. Solo las cuentas con el claim admin: true pueden editar el catálogo y subir fotos. No hay registro público. Para establecer o recuperar la contraseña, completar el email y pulsar «Crear o recuperar mi contraseña». Firebase envía el enlace cuando el administrador solicita esa acción.

La configuración web de Firebase es pública; no contiene claves privadas. Los permisos se aplican con firestore.rules y storage.rules. Las credenciales, datos locales y copias no se suben a GitHub.

## Desarrollo y despliegue

Requiere Node.js 22 o superior. No necesita instalar dependencias para iniciar el servidor.

```powershell
npm start
npm test
firebase deploy --only firestore:rules,storage --project advan-975bb
```

El navegador local y la web publicada usan los mismos servicios Firebase. Los visitantes consultan el catálogo público mediante REST; Auth se importa al abrir el acceso y las herramientas de administración se descargan después de verificar la sesión. Firestore para escritura y Storage se importan cuando se necesitan. Los endpoints de server.js se conservan para compatibilidad y pruebas del prototipo.

GitHub Actions ejecuta las pruebas y publica la carpeta public en GitHub Pages al subir a main. Firebase Hosting está desactivado. Firebase solo proporciona los servicios de catálogo, acceso y fotos; sus reglas se publican con el comando anterior. No se almacenan credenciales de Google Cloud en GitHub.

## Catálogo y fotos

El catálogo público se guarda en Firestore, documento store/main. La aplicación limita su tamaño a 850 KB; antes de acercarse al límite, separar el catálogo en documentos por producto. Las fotos se guardan en products/{uid}/… en el bucket advan-975bb.firebasestorage.app.

Cada producto admite hasta 8 fotos JPG, PNG o WebP, de hasta 5 MB cada una. La primera es la portada y se pueden reordenar. Para paletas se completan marca, modelo, precio, forma, balance, peso, materiales, nivel, potencia, control y tipo de jugador. Para zapatillas se configuran nivel, superficie, ajuste y talles. El recomendador solo usa atributos cargados y muestra resultados con el filtro «Ideal para vos».

El inicio prioriza destacados y ventas confirmadas, cargadas manualmente. Las categorías se recorren con flechas o deslizando. La búsqueda superior consulta todas las categorías. El carrito y el tema claro se conservan en el navegador.

La compra prepara un mensaje para WhatsApp. No procesa cobros, no registra un pedido confirmado y no descuenta stock automáticamente; la venta se confirma con el negocio.

## Mantenimiento

Respaldar Firestore y Storage para conservar los cambios posteriores a la migración. data/, backups/ y las credenciales locales están excluidos de GitHub y Hosting. La copia ZIP anterior a los temas permanece local.

scripts/firebase-manage.cjs usa una sesión local de Google Cloud sin guardar tokens. El comando admin exige como argumento el email expresamente aprobado. No asignar permisos a otras cuentas sin autorización.

Las ubicaciones y la facturación existente se autorizaron durante la configuración. El uso puede generar cargos según las tarifas de Firebase.

## Coincidencias y fotos ampliadas

El quiz cuenta cada preferencia por igual: primero se muestran todas las coincidencias y después las alternativas con una menos, hasta las de menor afinidad. El presupuesto se considera una preferencia y los productos que lo superan se identifican; las zapatillas deben tener el talle solicitado. Los atributos vacíos no cuentan como coincidencia. Se puede cambiar manualmente el orden de los resultados.

La barra superior de la tienda permanece visible al desplazarse en todas sus vistas. En administración sigue oculta. Los precios se destacan sin mostrar cantidades de stock. Desde el detalle, presionar la foto abre un modal centrado con márgenes visibles con zoom de 100% a 500%, rueda, gesto de dos dedos, arrastre, navegación entre fotos y cierre con Volver atrás, Escape o clic fuera del modal.
## Talles y división

Las categorías permiten habilitar filtros por talle y por masculino, femenino y unisex desde su edición en administración. Calzado e indumentaria los muestran por defecto; paletas muestra división. Los datos se completan en la ficha de cada producto, sin deducirlos del nombre. Los productos unisex aparecen también al filtrar masculino o femenino. Los talles existentes del recomendador se conservan; los nuevos talles se usan tanto para filtros como para recomendaciones. Se admiten talles numéricos, medios talles con punto y talles de indumentaria como S, M y L.

Para zapatillas se cargan equivalencias por modelo, una línea `AR | US | CM` por talle disponible, indicando US hombre o mujer. CM es opcional. Los modelos mixtos admiten una cuarta columna `hombre` o `mujer` por línea. Los talles solo admiten números positivos: `7,5`, `7.50` y `07.5` se unifican como `7.5`; indumentaria conserva talles como S/M/L. El buscador de talle acepta AR o US con coma o punto y el carrito muestra ambas medidas.

El usuario autorizó aplicar una tabla orientativa ADVAN a los talles anteriores. La convención de referencia es AR = US hombre + 32 y AR = US mujer + 30.5; es una equivalencia orientativa de la tienda, no una tabla oficial de cada fabricante. Se interpretaron los valores anteriores menores de 20 como US y los mayores como AR; los prefijos HOMBRE/DAMA se conservaron como división de cada variante. La ficha indica «Equivalencias orientativas» hasta que el administrador revise la etiqueta o tabla del modelo y marque la casilla de revisión. `scripts/shoe-sizes.cjs` prepara la migración; `--apply` guarda con control de concurrencia y respaldo previo en `backups/`. No se debe ejecutar nuevamente para reemplazar equivalencias ya revisadas.

El carrito agrupa por producto y talle, permite sumar/restar unidades y comprueba disponibilidad, variantes y precios antes de preparar WhatsApp.

## Disponibilidad, ofertas y navegación

Administración incluye búsqueda por nombre, modelo, marca y categoría. «Marcar agotado» mantiene el producto visible con foto gris y bloquea su compra; «Habilitar» lo vuelve a ofrecer. No se muestran cantidades de inventario.

Cada producto admite una oferta con precio inferior al habitual y finalización en hora argentina. «Ofertas» aparece primero mientras exista una oferta vigente. Al vencer, el precio habitual se restablece y el producto deja esa sección. Los filtros, el recomendador y el carrito usan el mismo precio vigente.

La barra de categorías aparece debajo del banner y se acopla bajo el menú fijo al desplazarse. Al volver arriba recupera su lugar. En las vistas de categoría y búsqueda permanece debajo del menú; administración conserva su vista sin esas barras.

## Rendimiento y conservación de imágenes

El inicio crea cuatro tarjetas por categoría y agrega cuatro al acercarse al final del carrusel. Las categorías, búsquedas y resultados del quiz muestran 24 productos inicialmente y agregan 20 con «Cargar más». El conteo conserva el total filtrado; las imágenes fuera de la vista usan carga diferida. El documento actual de Firestore sigue conteniendo los metadatos del catálogo completo; la paginación limita tarjetas y fotos, sin cambiar el modelo de datos existente.

Las sugerencias de búsqueda empiezan con dos caracteres, esperan 150 ms y muestran hasta cinco coincidencias más un enlace a todos los resultados. No consultan Firebase por cada tecla.

El catálogo público se conserva un minuto en localStorage y queda disponible como respaldo sin conexión. Antes de preparar un pedido o editar desde administración se exige una lectura actualizada del servidor. El service worker guarda archivos públicos y hasta 120 imágenes accesibles; las fotos remotas aprovechan además su caché HTTP de un año. No guarda respuestas de Auth, formularios ni operaciones de base de datos. Los recursos de administración y zoom se descargan al usarlos. Para una publicación que cambie la estructura de la aplicación, actualizar `VERSION` en `public/sw.js`.

`scripts/optimize-images.cjs` crea WebP de hasta 480 px (tarjetas, calidad 84) y 1600 px (detalle, calidad 90), sin recortar ni ampliar. Si la copia resulta más pesada, conserva el original para esa vista. El zoom siempre usa el original. El manifiesto público compacto relaciona cada foto con sus copias. Los originales y sus URLs en el catálogo permanecen intactos; también se respaldan localmente con SHA-256 en `backups/image-originals/`. Las nuevas cargas desde administración conservan el original y generan derivados cuando el navegador lo permite.

Para repetir la optimización: instalar la herramienta con `npm install --prefix data/image-tools sharp --no-audit --no-fund` y ejecutar `node scripts/optimize-images.cjs` con una sesión autorizada de gcloud. El proceso se puede reanudar, verifica las copias subidas y no contiene operaciones de borrado. Los informes y el progreso permanecen en `data/`, excluidos del repositorio.
