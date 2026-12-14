# ADVAN

Tienda de pádel con Firebase Authentication, Cloud Firestore y Cloud Storage.

- Web: https://advan-975bb.web.app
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
firebase deploy --project advan-975bb
```

El navegador local y la web publicada usan los mismos servicios Firebase. El SDK se carga desde el CDN oficial. Los endpoints de server.js se conservan para compatibilidad y pruebas del prototipo; la web activa usa firebase-client.js.

GitHub Actions ejecuta las pruebas en cada push o pull request. El despliegue a Firebase se realiza desde una sesión autorizada con el comando anterior; no se almacenan credenciales de despliegue en GitHub.

## Catálogo y fotos

El catálogo público se guarda en Firestore, documento store/main. La aplicación limita su tamaño a 850 KB; antes de acercarse al límite, separar el catálogo en documentos por producto. Las fotos se guardan en products/{uid}/… en el bucket advan-975bb.firebasestorage.app.

Cada producto admite hasta 8 fotos JPG, PNG o WebP, de hasta 5 MB cada una. La primera es la portada y se pueden reordenar. Para paletas se completan marca, modelo, precio, forma, balance, peso, materiales, nivel, potencia, control y tipo de jugador. Para zapatillas se configuran nivel, superficie, ajuste y talles. El recomendador solo usa atributos cargados y muestra resultados con el filtro «Ideal para vos».

El inicio prioriza destacados y ventas confirmadas, cargadas manualmente. Las categorías se recorren con flechas o deslizando. La búsqueda superior consulta todas las categorías. El carrito y la apariencia claro/oscuro/sistema se conservan en el navegador.

La compra prepara un mensaje para WhatsApp. No procesa cobros, no registra un pedido confirmado y no descuenta stock automáticamente; la venta se confirma con el negocio.

## Mantenimiento

Respaldar Firestore y Storage para conservar los cambios posteriores a la migración. data/, backups/ y las credenciales locales están excluidos de GitHub y Hosting. La copia ZIP anterior a los temas permanece local.

scripts/firebase-manage.cjs usa una sesión local de Google Cloud sin guardar tokens. El comando admin exige como argumento el email expresamente aprobado. No asignar permisos a otras cuentas sin autorización.

Las ubicaciones y la facturación existente se autorizaron durante la configuración. El uso puede generar cargos según las tarifas de Firebase.
