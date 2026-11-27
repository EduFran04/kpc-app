import { Component, NgZone, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { Html5Qrcode } from 'html5-qrcode';
import { DemoStoreService } from '../core/demo-store.service';
import { Regla, ResultadoRegla, Usuario, calcularRegla, dinero, nombreCompleto } from '../core/models';

@Component({
  selector: 'app-caja',
  templateUrl: './caja.page.html',
  styleUrls: ['./caja.page.scss'],
  standalone: false,
})
export class CajaPage implements OnInit, OnDestroy {
  codigo = '';
  monto: number | null = null;
  reglaId = 'compra-100';
  reglas: Regla[] = [];
  cliente: Usuario | null = null;
  error = '';
  aviso = '';
  camara = '';
  confirmarReset = false;
  private lector: Html5Qrcode | null = null;

  readonly dinero = dinero;
  readonly nombreCompleto = nombreCompleto;

  constructor(
    private store: DemoStoreService,
    private router: Router,
    private zone: NgZone,
  ) {}

  ngOnInit(): void {
    this.store.data$.subscribe((data) => {
      this.reglas = data.reglas.filter((regla) => regla.activa);
      if (!this.reglas.some((regla) => regla.id === this.reglaId) && this.reglas[0]) {
        this.reglaId = this.reglas[0].id;
      }
    });
  }

  async ngOnDestroy(): Promise<void> {
    await this.cerrarCamara();
  }

  async abrirCamara(): Promise<void> {
    this.camara = '';
    this.error = '';
    try {
      this.lector = new Html5Qrcode('lector');
      await this.lector.start(
        { facingMode: 'environment' },
        { fps: 8, qrbox: { width: 220, height: 220 } },
        (texto) => this.zone.run(() => this.usarCodigo(texto)),
        () => undefined,
      );
    } catch {
      this.camara = 'No se pudo abrir la cámara. Escribe el código a mano.';
      await this.cerrarCamara();
    }
  }

  buscar(): void {
    this.error = '';
    this.aviso = '';
    const cliente = this.store.buscarCliente(this.codigo);
    this.cliente = cliente;
    if (!cliente) {
      this.error = 'No hay un cliente con ese código.';
    }
  }

  reglaElegida(): Regla | undefined {
    return this.reglas.find((regla) => regla.id === this.reglaId);
  }

  vistaPrevia(): ResultadoRegla | null {
    const regla = this.reglaElegida();
    if (!regla || this.monto === null || this.monto === undefined) {
      return null;
    }
    return calcularRegla(regla, Number(this.monto));
  }

  confirmar(): void {
    if (!this.cliente || this.monto === null) {
      this.error = 'Busca un cliente y escribe el monto.';
      return;
    }
    const resultado = this.store.cargarCompra(this.cliente.codigo, Number(this.monto), this.reglaId);
    if (resultado.mensaje) {
      this.error = resultado.mensaje;
      this.aviso = '';
      return;
    }
    this.error = '';
    if (resultado.puntos) {
      this.aviso = `Listo. Se sumaron ${resultado.puntos} puntos a ${this.cliente.nombres}.`;
    } else {
      this.aviso = `Listo. Descuento de ${dinero(resultado.descuento ?? 0)} con ${resultado.nombre}.`;
    }
    this.cliente = this.store.buscarCliente(this.cliente.codigo);
    this.monto = null;
  }

  configuracion(): void {
    this.router.navigateByUrl('/caja/configuracion');
  }

  crearCuenta(): void {
    this.router.navigateByUrl('/create-account');
  }

  salir(): void {
    this.store.salir();
    void this.router.navigateByUrl('/home', { replaceUrl: true });
  }

  instalar(): void {
    this.router.navigateByUrl('/instalar');
  }

  pedirRestablecer(): void {
    this.confirmarReset = true;
  }

  restablecer(): void {
    this.store.restablecer();
    void this.router.navigateByUrl('/home', { replaceUrl: true });
  }

  private usarCodigo(texto: string): void {
    this.codigo = texto.replace(/^kpc:/i, '').trim();
    this.buscar();
    void this.cerrarCamara();
  }

  private async cerrarCamara(): Promise<void> {
    if (!this.lector) {
      return;
    }
    try {
      if (this.lector.isScanning) {
        await this.lector.stop();
      }
      this.lector.clear();
    } catch {
      // The camera element may already be gone.
    }
    this.lector = null;
  }
}
