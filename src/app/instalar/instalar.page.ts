import { AfterViewInit, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import QRCode from 'qrcode';

interface InstalacionDiferida extends Event {
  prompt(): Promise<void>;
}

@Component({
  selector: 'app-instalar',
  templateUrl: './instalar.page.html',
  styleUrls: ['./instalar.page.scss'],
  standalone: false,
})
export class InstalarPage implements OnInit, AfterViewInit {
  url = '';
  puedeInstalar = false;
  private evento: InstalacionDiferida | null = null;

  @ViewChild('qrInstalar') qrInstalar?: ElementRef<HTMLCanvasElement>;

  async ngOnInit(): Promise<void> {
    this.url = window.location.origin;
    window.addEventListener('beforeinstallprompt', (event) => {
      event.preventDefault();
      this.evento = event as InstalacionDiferida;
      this.puedeInstalar = true;
    });
  }

  async ngAfterViewInit(): Promise<void> {
    await this.pintar();
  }

  async instalar(): Promise<void> {
    if (!this.evento) {
      return;
    }
    await this.evento.prompt();
    this.puedeInstalar = false;
    this.evento = null;
  }

  private async pintar(): Promise<void> {
    const canvas = this.qrInstalar?.nativeElement;
    if (!canvas) {
      return;
    }
    await QRCode.toCanvas(canvas, this.url, {
      width: 220,
      margin: 1,
      color: { dark: '#171526', light: '#ffffff' },
    });
  }
}
