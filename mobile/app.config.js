/**
 * Configuración dinámica: parte de app.json y agrega lo que sale de variables de EAS (nunca del repo).
 *
 * - GOOGLE_MAPS_API_KEY: clave de Google Maps para Android (RF-18). Sin ella, el mapa nativo de Android
 *   se cierra al abrir, así que la app lo oculta y muestra la lista del día (extra.mapasDisponibles).
 * - GOOGLE_SERVICES_JSON: archivo de Firebase para las notificaciones push (RF-19). En EAS es una
 *   variable de tipo archivo; en local se usa mobile/google-services.json si existe (está en .gitignore).
 *
 * Crear las variables (una sola vez):
 *   eas env:create --name GOOGLE_MAPS_API_KEY --value "<clave>" --environment preview --visibility secret
 *   eas env:create --name GOOGLE_SERVICES_JSON --type file --value ./google-services.json --environment preview --visibility secret
 */
const fs = require('fs');
const path = require('path');

module.exports = ({ config }) => {
  const claveMapas = process.env.GOOGLE_MAPS_API_KEY || '';
  const googleServices =
    process.env.GOOGLE_SERVICES_JSON || (fs.existsSync(path.join(__dirname, 'google-services.json')) ? './google-services.json' : undefined);

  return {
    ...config,
    android: {
      ...config.android,
      ...(googleServices ? { googleServicesFile: googleServices } : {}),
    },
    plugins: [
      ...config.plugins.filter((p) => p !== 'expo-build-properties'),
      [
        'expo-build-properties',
        {
          // La app habla con la API de la laptop por HTTP en la red local (feria y pruebas).
          android: { usesCleartextTraffic: true },
        },
      ],
      ...(claveMapas ? [['react-native-maps', { androidGoogleMapsApiKey: claveMapas }]] : []),
      // RF-20: widget de la pantalla de inicio (4 x 2 celdas), se redibuja cada 30 min y al abrir la app.
      [
        'react-native-android-widget',
        {
          widgets: [
            {
              name: 'ProximoViaje',
              label: 'GO-GROUP · Próximo viaje',
              description: 'Tu próximo viaje y la siguiente actividad',
              minWidth: '250dp',
              minHeight: '110dp',
              targetCellWidth: 4,
              targetCellHeight: 2,
              resizeMode: 'horizontal|vertical',
              previewImage: './assets/widget-preview.png',
              updatePeriodMillis: 1800000,
            },
          ],
        },
      ],
      // RF-19: ícono blanco con transparencia para la barra de estado y el color de acento.
      ['expo-notifications', { icon: './assets/android-icon-monochrome.png', color: '#5594F7', defaultChannel: 'default' }],
    ],
    extra: {
      ...config.extra,
      // En Android, el mapa solo se muestra si la compilación trae la clave. En Expo Go siempre funciona.
      mapasDisponibles: Boolean(claveMapas),
    },
  };
};
