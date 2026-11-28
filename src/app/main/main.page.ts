import { ChangeDetectorRef, Component, NgZone, OnInit } from '@angular/core';
import { DemoStoreService } from '../core/demo-store.service';
import { DemoData, Movimiento, Regla, RegistroCliente, Usuario, describirRegla, dinero, nombreCompleto, registrosDelCliente } from '../core/models';

@Component({
  selector: 'app-main',
  templateUrl: './main.page.html',
  styleUrls: ['./main.page.scss'],
  standalone: false,
})
export class MainPage implements OnInit {
  usuario: Usuario | null = null;
  reglas: Regla[] = [];
  registros: RegistroCliente[] = [];
  ayuda = false;
  readonly dinero = dinero;
  readonly describirRegla = describirRegla;
  readonly nombreCompleto = nombreCompleto;
  private reloj = 0;
  private movimientos: Movimiento[] = [];

  constructor(
    private store: DemoStoreService,
    private zone: NgZone,
    private cambios: ChangeDetectorRef,
  ) {}

  ngOnInit(): void {
    this.store.usuario$.subscribe(() => {
      this.zone.run(() => this.aplicar(this.store.leerDatos()));
    });
    this.store.data$.subscribe((data) => {
      this.zone.run(() => this.aplicar(data));
    });
  }

  ionViewWillEnter(): void {
    void this.refrescar();
    window.clearInterval(this.reloj);
    this.reloj = window.setInterval(() => {
      void this.refrescar();
    }, 2000);
  }

  private async refrescar(): Promise<void> {
    await this.store.recargar();
    this.zone.run(() => this.aplicar(this.store.leerDatos()));
  }

  private aplicar(data: DemoData): void {
    this.usuario = this.store.usuarioActual();
    this.reglas = data.reglas.filter((regla) => regla.activa);
    this.movimientos = data.movimientos;
    this.registros = this.usuario ? registrosDelCliente(this.usuario, this.movimientos) : [];
    queueMicrotask(() => this.cambios.detectChanges());
  }

  ionViewWillLeave(): void {
    window.clearInterval(this.reloj);
  }

  valorEnDolares(): number {
    return this.usuario?.puntos ?? 0;
  }
}
