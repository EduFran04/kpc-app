import { ChangeDetectorRef, Component, NgZone } from '@angular/core';
import { Router } from '@angular/router';
import { AlertController } from '@ionic/angular';
import { avisar } from '../core/avisar';
import { DemoStoreService } from '../core/demo-store.service';

@Component({
  selector: 'app-cambiar-clave',
  templateUrl: './cambiar-clave.page.html',
  styleUrls: ['./cambiar-clave.page.scss'],
  standalone: false,
})
export class CambiarClavePage {
  password = '';
  confirmacion = '';
  error = '';
  verNueva = false;
  verConfirma = false;

  constructor(
    private store: DemoStoreService,
    private router: Router,
    private zone: NgZone,
    private cambios: ChangeDetectorRef,
    private alertas: AlertController,
  ) {}

  async guardar(): Promise<void> {
    if (this.password !== this.confirmacion) {
      this.zone.run(() => {
        this.error = 'Las contraseñas no coinciden.';
        this.cambios.detectChanges();
      });
      await avisar(this.zone, this.alertas, 'No se guardó', 'Las contraseñas no coinciden.');
      return;
    }
    const error = (await this.store.cambiarPassword(this.password)) ?? '';
    this.zone.run(() => {
      this.error = error;
      this.cambios.detectChanges();
    });
    if (error) {
      await avisar(this.zone, this.alertas, 'No se guardó', error);
      return;
    }
    await avisar(this.zone, this.alertas, 'Guardado', 'Tu contraseña quedó guardada.', () => {
      void this.router.navigateByUrl('/cliente/inicio', { replaceUrl: true });
    });
  }
}
