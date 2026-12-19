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

El navegador local y la web publicada usan los mismos servicios Firebase. El SDK se carga desde el CDN oficial. Los endpoints de server.js se conservan para compatibilidad y pruebas del prototipo; la web activa usa firebase-client.js.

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

Para zapatillas se cargan equivalencias por modelo, una línea `AR | US | CM` por talle disponible, indicando US hombre o mujer. CM es opcional. El catálogo anterior tiene talles mezclados: se conservan sin conversión automática y se consultan como «Talles anteriores (sin revisar)» hasta que el administrador complete los pares. La ficha y el carrito muestran AR y US juntos para los modelos revisados. El carrito agrupa por producto y talle, permite sumar/restar unidades y comprueba disponibilidad, variantes y precios antes de preparar WhatsApp.

## Disponibilidad, ofertas y navegación

Administración incluye búsqueda por nombre, modelo, marca y categoría. «Marcar agotado» mantiene el producto visible con foto gris y bloquea su compra; «Habilitar» lo vuelve a ofrecer. No se muestran cantidades de inventario.

Cada producto admite una oferta con precio inferior al habitual y finalización en hora argentina. «Ofertas» aparece primero mientras exista una oferta vigente. Al vencer, el precio habitual se restablece y el producto deja esa sección. Los filtros, el recomendador y el carrito usan el mismo precio vigente.

La barra de categorías aparece debajo del banner y se acopla bajo el menú fijo al desplazarse. Al volver arriba recupera su lugar. En las vistas de categoría y búsqueda permanece debajo del menú; administración conserva su vista sin esas barras.
