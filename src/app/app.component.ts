import { ChangeDetectorRef, Component, NgZone } from '@angular/core';
import { Router } from '@angular/router';
import { rutaDeUsuario } from './core/auth.guards';
import { DemoStoreService } from './core/demo-store.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent {
  hayActualizacion = false;
  private registro: ServiceWorkerRegistration | null = null;
  private esperandoRecarga = false;

  constructor(
    private store: DemoStoreService,
    private router: Router,
    private zone: NgZone,
    private cambios: ChangeDetectorRef,
  ) {
    window.addEventListener('pageshow', () => {
      const usuario = this.store.usuarioActual();
      const ruta = window.location.pathname;
      const esEntrada = ruta === '/' || ruta.endsWith('/home') || ruta.endsWith('/login');
      if (!usuario || !esEntrada) {
        return;
      }
      void this.router.navigateByUrl(rutaDeUsuario(usuario), { replaceUrl: true });
    });
    void this.vigilarActualizaciones();
  }

  actualizar(): void {
    const esperando = this.registro?.waiting;
    if (!esperando) {
      window.location.reload();
      return;
    }
    this.esperandoRecarga = true;
    esperando.postMessage({ type: 'SKIP_WAITING' });
  }

  private async vigilarActualizaciones(): Promise<void> {
    if (!('serviceWorker' in navigator)) {
      return;
    }
    const registro = await navigator.serviceWorker.register('sw.js').catch(() => null);
    if (!registro) {
      return;
    }
    this.registro = registro;
    const avisar = () => {
      if (!navigator.serviceWorker.controller) {
        registro.waiting?.postMessage({ type: 'SKIP_WAITING' });
        return;
      }
      this.zone.run(() => {
        this.hayActualizacion = true;
        this.cambios.detectChanges();
      });
    };
    if (registro.waiting) {
      avisar();
    }
    registro.addEventListener('updatefound', () => {
      const nuevo = registro.installing;
      nuevo?.addEventListener('statechange', () => {
        if (nuevo.state === 'installed') {
          avisar();
        }
      });
    });
    navigator.serviceWorker.addEventListener('controllerchange', () => {
      if (!this.esperandoRecarga) {
        return;
      }
      window.location.reload();
    });
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'visible') {
        void registro.update();
      }
    });
    window.setInterval(() => void registro.update(), 60000);
  }
}
