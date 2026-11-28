import { NgZone } from '@angular/core';
import { AlertController } from '@ionic/angular';

export async function avisar(
  zone: NgZone,
  alertas: AlertController,
  titulo: string,
  mensaje: string,
  alCerrar?: () => void,
): Promise<void> {
  await zone.run(async () => {
    const abierta = await alertas.getTop();
    if (abierta) {
      await abierta.dismiss();
    }
    const alerta = await alertas.create({
      header: titulo,
      message: mensaje,
      backdropDismiss: false,
      cssClass: 'kpc-alert',
      buttons: [{ text: 'Entendido', handler: () => alCerrar?.() }],
    });
    await alerta.present();
  });
}
