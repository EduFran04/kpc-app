import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { DemoStoreService } from '../core/demo-store.service';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false,
})
export class HomePage {
  constructor(
    private router: Router,
    private store: DemoStoreService,
  ) {}

  ionViewWillEnter(): void {
    const usuario = this.store.usuarioActual();
    if (!usuario) {
      return;
    }
    void this.router.navigateByUrl(usuario.rol === 'caja' ? '/caja' : '/cliente/inicio', { replaceUrl: true });
  }

  login(): void {
    void this.router.navigateByUrl('/login', { replaceUrl: true });
  }
}
