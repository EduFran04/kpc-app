import { Component } from '@angular/core';
import QRCode from 'qrcode';
import { DemoStoreService } from '../core/demo-store.service';
import { Usuario } from '../core/models';

@Component({
  selector: 'app-cliente',
  templateUrl: './cliente.page.html',
  styleUrls: ['./cliente.page.scss'],
  standalone: false,
})
export class ClientePage {
  qrAbierto = false;
  qrImagen = '';
  usuario: Usuario | null = null;

  constructor(private store: DemoStoreService) {
    this.store.usuario$.subscribe((usuario) => {
      this.usuario = usuario;
    });
  }

  async abrirQr(): Promise<void> {
    if (!this.usuario) {
      return;
    }
    this.qrImagen = await QRCode.toDataURL(`kpc:${this.usuario.codigo}`, {
      width: 280,
      margin: 1,
      color: { dark: '#171526', light: '#ffffff' },
    });
    this.qrAbierto = true;
  }

  cerrarQr(): void {
    this.qrAbierto = false;
    this.store.recargar();
  }
}
