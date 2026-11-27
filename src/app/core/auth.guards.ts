import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { DemoStoreService } from './demo-store.service';
import { Usuario } from './models';

export function rutaDeUsuario(usuario: Usuario): string {
  if (usuario.rol === 'caja') {
    return '/caja';
  }
  if (usuario.debeCambiarPassword) {
    return '/cambiar-clave';
  }
  return '/cliente/inicio';
}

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
  if (usuario.debeCambiarPassword) {
    return router.createUrlTree(['/cambiar-clave']);
  }
  return true;
};

export const claveGuard: CanActivateFn = () => {
  const store = inject(DemoStoreService);
  const router = inject(Router);
  const usuario = store.usuarioActual();
  if (!usuario) {
    return router.createUrlTree(['/login']);
  }
  if (usuario.rol !== 'cliente') {
    return router.createUrlTree(['/caja']);
  }
  if (!usuario.debeCambiarPassword) {
    return router.createUrlTree(['/cliente/inicio']);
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
    return router.createUrlTree([rutaDeUsuario(usuario)]);
  }
  return true;
};
