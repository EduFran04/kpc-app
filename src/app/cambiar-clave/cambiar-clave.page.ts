import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { DemoStoreService } from '../core/demo-store.service';

@Component({
  selector: 'app-cambiar-clave',
  templateUrl: './cambiar-clave.page.html',
  styleUrls: ['./cambiar-clave.page.scss'],
  standalone: false,
})
export class CambiarClavePage {
  password = '';
  confirmacion = '';
  error = '';
  verNueva = false;
  verConfirma = false;

  constructor(
    private store: DemoStoreService,
    private router: Router,
  ) {}

  async guardar(): Promise<void> {
    if (this.password !== this.confirmacion) {
      this.error = 'Las contraseñas no coinciden.';
      return;
    }
    this.error = (await this.store.cambiarPassword(this.password)) ?? '';
    if (this.error) {
      return;
    }
    void this.router.navigateByUrl('/cliente/inicio', { replaceUrl: true });
  }
}
