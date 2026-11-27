import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { DemoStoreService } from '../core/demo-store.service';

@Component({
  selector: 'app-login',
  templateUrl: './login.page.html',
  styleUrls: ['./login.page.scss'],
  standalone: false,
})
export class LoginPage {
  correo = '';
  password = '';
  error = '';

  constructor(
    private store: DemoStoreService,
    private router: Router,
  ) {}

  entrar(): void {
    this.error = this.store.entrar(this.correo, this.password) ?? '';
    if (this.error) {
      return;
    }
    const usuario = this.store.usuarioActual();
    this.router.navigateByUrl(usuario?.rol === 'caja' ? '/caja' : '/cliente/inicio');
  }
}
