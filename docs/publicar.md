# Publicar una versión

[← Volver al README](../README.md)

1. En una rama, cambia `nuvora.version` en `gradle.properties`, cuéntala en `CHANGELOG.md` y llévala a `developer`.
2. Pasa `developer` a `main` con un pull request.
3. En `main`, crea la etiqueta con ese mismo número y súbela: `git tag v3.0.0` y `git push origin v3.0.0`.

`release.yml` comprueba que la etiqueta coincida y salga de `main`, repite las pruebas, compila el APK, comprueba su firma y lo
deja en la página de la versión, con la bienvenida de `.github/release.sh` y lo que dice `CHANGELOG.md`.

Cuando esa página existe, la app instalada avisa y se actualiza sola: usa su archivo `Nuvora.apk` y la lista que va debajo de
«Novedades». No cambies esos dos nombres.

## Antes de la 3.0.0

La 2.2.0 usa el servidor de `nuvora.expo.app`, y la 3.0.0 usa `nuvora-api`. Al actualizar, cada persona encuentra sus datos solo
si `nuvora-api` ya tiene la base de datos real y firma las sesiones con la misma clave. El orden está en
[sus migraciones](https://github.com/DaR3kDev/nuvora-api/blob/main/migrations/README.md): la 2.2.0 y el navegador de Expo dejan
de funcionar con ese cambio.

El código de la 2.2.0, con su web y su servidor, está en la etiqueta `v2.2.0`.

## La firma, solo la primera vez

La firma de la app está en Expo. Sin ella, Android no deja actualizar la que ya está instalada. Se baja una vez, desde una copia
de la 2.2.0, que es la que Expo reconoce:

```powershell
git worktree add ../nuvora-firma v2.2.0
cd ../nuvora-firma
bunx eas-cli credentials --platform android
```

Elige el perfil `preview`, **credentials.json** y **Download credentials from EAS to credentials.json**. Después, en esa misma
carpeta:

```powershell
Get-Content -Raw credentials.json | gh secret set ANDROID_CREDENTIALS
$key = (Get-Content -Raw credentials.json | ConvertFrom-Json).android.keystore.keystorePath
[Convert]::ToBase64String([IO.File]::ReadAllBytes((Resolve-Path $key))) | gh secret set ANDROID_KEYSTORE
```

Guarda una copia de `credentials.json` y de `credentials/` fuera del computador, y nunca los subas a GitHub: si la firma se
pierde, nadie podrá actualizar.

Con esos archivos en la raíz de este proyecto, `./gradlew :app:assembleRelease -Pcredentials=credentials.json` crea aquí el APK
que se publica.

## Tiendas

Todavía no está en ninguna. Google Play no deja que una app se actualice por su cuenta: antes de publicarla allí hay que quitar
`REQUEST_INSTALL_PACKAGES` del manifiesto y la pantalla de actualizar.
