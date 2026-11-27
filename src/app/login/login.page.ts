import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { rutaDeUsuario } from '../core/auth.guards';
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
  verClave = false;

  constructor(
    private store: DemoStoreService,
    private router: Router,
  ) {}

  ionViewWillEnter(): void {
    this.seguirSiHaySesion();
  }

  async entrar(): Promise<void> {
    this.error = (await this.store.entrar(this.correo, this.password)) ?? '';
    if (this.error) {
      return;
    }
    this.seguirSiHaySesion();
  }

  private seguirSiHaySesion(): void {
    const usuario = this.store.usuarioActual();
    if (!usuario) {
      return;
    }
    void this.router.navigateByUrl(rutaDeUsuario(usuario), { replaceUrl: true });
  }
}
