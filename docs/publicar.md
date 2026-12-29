# Publicar una versión

[← Volver al README](../README.md)

1. En una rama, cambia la versión en `package.json` y en `app.json` (el CI exige que coincidan), cuéntala en
   `CHANGELOG.md` y llévala a `developer`.
2. Pasa `developer` a `main` con un pull request.
3. En `main`, crea la etiqueta con ese mismo número y súbela: `git tag v1.3.0` y `git push origin v1.3.0`.

`release.yml` comprueba que la etiqueta coincida y salga de `main`, repite esas comprobaciones, aplica las migraciones,
publica el servidor, compila el APK, comprueba su firma y lo deja en la página de la versión, con la bienvenida de
`.github/release.sh` y lo que dice `CHANGELOG.md`. Tarda una media hora. El APK se compila en GitHub, así que no gasta las
compilaciones gratis de Expo.

Cuando esa página existe, la app instalada avisa y se actualiza sola: usa su archivo `Nuvora.apk` y la lista que va debajo de
«Novedades». No cambies esos dos nombres. Las versiones anteriores a la 2.1.0 no avisan: hay que instalarla a mano una vez.

Si cambias la base de datos de sitio o su clave, vuelve a publicar el servidor: guarda esos datos al publicarse.

Solo la primera vez: crea un token en [expo.dev](https://expo.dev/settings/access-tokens) y guárdalo en GitHub con
`gh secret set EXPO_TOKEN`. Los secretos de la base de datos siguen solo en Expo.

## Tiendas

`.eas/workflows/create-production-builds.yml` crea los paquetes para las tiendas en Expo. Se ejecuta a mano:
en expo.dev, **Workflows → Run workflow**, o con `bunx eas-cli workflow:run create-production-builds.yml`.
Google Play no deja que una app se actualice por su cuenta: antes de publicarla allí hay que quitar
`REQUEST_INSTALL_PACKAGES` de `app.json` y dejar `canUpdate` en `false`.
El de iOS está apagado porque necesita una cuenta de Apple Developer.

## A mano

El servidor va en Expo Hosting y la app instalada lo busca en el `origin` de `app.json`. Los secretos
viven en el entorno `production` de Expo, nunca en la app.

1. Solo la primera vez: `bunx eas-cli env:push production --path .env` y
   `bunx eas-cli env:create production --name BETTER_AUTH_URL --value https://nuvora.expo.app --visibility plaintext`.
2. `bun run db:migrate` si hay migraciones nuevas.
3. `bunx expo export --platform web`
4. `bunx eas-cli deploy --prod --environment production --no-source-maps`. Con los mapas de depuración del
   servidor se pasa del máximo de Expo (60 MB).
5. `bunx eas-cli build --profile preview --platform android` crea un APK en Expo para instalar, y gasta
   una de sus compilaciones gratis del mes. Con
   `--profile production` crea el paquete para Google Play.
6. `bunx eas-cli submit --profile production --platform android` lo sube a Google Play como borrador de
   prueba interna. Hace falta una cuenta de desarrollador, la app creada en Play Console y su clave de
   servicio guardada en Expo.

Si cambia solo el servidor, basta con los pasos 2 a 4. La app instalada no se actualiza sola.
