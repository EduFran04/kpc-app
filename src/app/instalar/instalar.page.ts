import { AfterViewInit, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import QRCode from 'qrcode';

@Component({
  selector: 'app-instalar',
  templateUrl: './instalar.page.html',
  styleUrls: ['./instalar.page.scss'],
  standalone: false,
})
export class InstalarPage implements OnInit, AfterViewInit {
  url = '';

  @ViewChild('qrInstalar') qrInstalar?: ElementRef<HTMLCanvasElement>;

  ngOnInit(): void {
    this.url = `${window.location.origin}/bajar.html`;
  }

  async ngAfterViewInit(): Promise<void> {
    await this.pintar();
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
