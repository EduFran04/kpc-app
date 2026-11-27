import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { DemoStoreService } from './demo-store.service';

export const clienteGuard: CanActivateFn = () => {
  const store = inject(DemoStoreService);
  const router = inject(Router);
  const usuario = store.usuarioActual();
  if (!usuario) {
    return router.createUrlTree(['/login']);
  }
  if (usuario.rol !== 'cliente') {
    return router.createUrlTree(['/caja']);
  }
  return true;
};

export const cajaGuard: CanActivateFn = () => {
  const store = inject(DemoStoreService);
  const router = inject(Router);
  const usuario = store.usuarioActual();
  if (!usuario) {
    return router.createUrlTree(['/login']);
  }
  if (usuario.rol !== 'caja') {
    return router.createUrlTree(['/cliente/inicio']);
  }
  return true;
};
