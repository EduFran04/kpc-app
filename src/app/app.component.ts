import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { DemoStoreService } from './core/demo-store.service';

@Component({
  selector: 'app-root',
  templateUrl: 'app.component.html',
  styleUrls: ['app.component.scss'],
  standalone: false,
})
export class AppComponent {
  constructor(
    private store: DemoStoreService,
    private router: Router,
  ) {
    window.addEventListener('pageshow', () => {
      const usuario = this.store.usuarioActual();
      const ruta = window.location.pathname;
      const esEntrada = ruta === '/' || ruta.endsWith('/home') || ruta.endsWith('/login');
      if (!usuario || !esEntrada) {
        return;
      }
      void this.router.navigateByUrl(usuario.rol === 'caja' ? '/caja' : '/cliente/inicio', { replaceUrl: true });
    });
  }
}
