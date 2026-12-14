// Start Firebase loading before the classic storefront script executes.
window.AdvanCloudReady=import('./firebase-client.js');
// The request handler reports loading errors in the UI.
window.AdvanCloudReady.catch(()=>{});
