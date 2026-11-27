import { Component, ElementRef, ViewChild } from '@angular/core';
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
  usuario: Usuario | null = null;

  @ViewChild('qrCanvas') qrCanvas?: ElementRef<HTMLCanvasElement>;

  constructor(private store: DemoStoreService) {
    this.store.usuario$.subscribe((usuario) => {
      this.usuario = usuario;
    });
  }

  abrirQr(): void {
    this.qrAbierto = true;
  }

  async pintarQr(): Promise<void> {
    const canvas = this.qrCanvas?.nativeElement;
    if (!canvas || !this.usuario) {
      return;
    }
    await QRCode.toCanvas(canvas, `kpc:${this.usuario.codigo}`, {
      width: 220,
      margin: 1,
      color: { dark: '#171526', light: '#ffffff' },
    });
  }
}
