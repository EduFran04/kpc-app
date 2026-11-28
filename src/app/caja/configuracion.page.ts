import { ChangeDetectorRef, Component, NgZone, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';
import { avisar } from '../core/avisar';
import { DemoStoreService } from '../core/demo-store.service';
import { Regla, describirRegla } from '../core/models';

@Component({
  selector: 'app-configuracion',
  templateUrl: './configuracion.page.html',
  styleUrls: ['./configuracion.page.scss'],
  standalone: false,
})
export class ConfiguracionPage implements OnInit {
  reglas: Regla[] = [];
  error = '';
  aviso = '';
  readonly describirRegla = describirRegla;
  private cargado = false;

  constructor(
    private store: DemoStoreService,
    private router: Router,
    private zone: NgZone,
    private cambios: ChangeDetectorRef,
    private alertas: AlertController,
  ) {}

  ngOnInit(): void {
    this.store.data$.subscribe((data) => {
      if (this.cargado) {
        return;
      }
      this.reglas = JSON.parse(JSON.stringify(data.reglas)) as Regla[];
      this.cargado = true;
    });
  }

  async guardar(): Promise<void> {
    const error = (await this.store.guardarReglas(this.reglas)) ?? '';
    const aviso = error ? '' : 'Los tipos quedaron guardados. La siguiente compra usa estos valores.';
    this.zone.run(() => {
      this.error = error;
      this.aviso = aviso;
      this.cambios.detectChanges();
    });
    await avisar(this.zone, this.alertas, error ? 'No se guardó' : 'Guardado', error || aviso);
  }

  volver(): void {
    this.router.navigateByUrl('/caja');
  }
}
