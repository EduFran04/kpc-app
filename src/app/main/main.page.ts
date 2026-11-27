import { ChangeDetectorRef, Component, NgZone, OnInit } from '@angular/core';
import { DemoStoreService } from '../core/demo-store.service';
import { Regla, Usuario, describirRegla, dinero, nombreCompleto } from '../core/models';

@Component({
  selector: 'app-main',
  templateUrl: './main.page.html',
  styleUrls: ['./main.page.scss'],
  standalone: false,
})
export class MainPage implements OnInit {
  usuario: Usuario | null = null;
  reglas: Regla[] = [];
  ayuda = false;
  readonly dinero = dinero;
  readonly describirRegla = describirRegla;
  readonly nombreCompleto = nombreCompleto;
  private reloj = 0;

  constructor(
    private store: DemoStoreService,
    private zone: NgZone,
    private cambios: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.store.usuario$.subscribe((usuario) => {
      this.usuario = usuario;
      this.pintar();
    });
    this.store.data$.subscribe((data) => {
      this.reglas = data.reglas.filter((regla) => regla.activa);
      this.pintar();
    });
  }

  ionViewWillEnter(): void {
    this.store.recargar();
    this.pintar();
    window.clearInterval(this.reloj);
    this.reloj = window.setInterval(() => {
      this.zone.run(() => {
        this.store.recargar();
        this.pintar();
      });
    }, 2000);
  }

  private pintar(): void {
    queueMicrotask(() => this.cambios.detectChanges());
  }

  ionViewWillLeave(): void {
    window.clearInterval(this.reloj);
  }

  valorEnDolares(): number {
    return this.usuario?.puntos ?? 0;
  }
}
