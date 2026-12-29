export { canUpdate } from './api/installer';
export { defineUpdateTask, watchUpdates } from './api/watch-updates';
export { installedVersion } from './model/installed-version';
export { formatSize, type Release } from './model/release';
export {
  cancelDownload,
  checkForUpdate,
  installUpdate,
  postponeUpdate,
  useAppUpdate,
} from './model/use-app-update';
