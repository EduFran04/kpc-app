import { Component } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { DemoStoreService } from '../core/demo-store.service';

@Component({
  selector: 'app-create-account',
  templateUrl: './create-account.page.html',
  styleUrls: ['./create-account.page.scss'],
  standalone: false,
})
export class CreateAccountPage {
  cuentaForm: FormGroup;
  error = '';
  codigoCreado = '';
  codigoSteam = '';
  verClave = false;
  verConfirma = false;

  constructor(
    formBuilder: FormBuilder,
    private store: DemoStoreService,
    private router: Router,
  ) {
    this.cuentaForm = formBuilder.group({
      nombres: new FormControl('', Validators.required),
      apellidos: new FormControl('', Validators.required),
      fecha_nacimiento: new FormControl('', Validators.required),
      correo: new FormControl('', [Validators.required, Validators.email]),
      telefono: new FormControl('', Validators.required),
      password: new FormControl('', [Validators.required, Validators.minLength(6)]),
      password_conf: new FormControl('', Validators.required),
    });
  }

  async crear(): Promise<void> {
    if (this.cuentaForm.invalid) {
      this.error = 'Completa los campos. La contraseña lleva al menos 6 caracteres.';
      this.cuentaForm.markAllAsTouched();
      return;
    }
    const valor = this.cuentaForm.value as {
      nombres: string;
      apellidos: string;
      fecha_nacimiento: string;
      correo: string;
      telefono: string;
      password: string;
      password_conf: string;
    };
    if (valor.password !== valor.password_conf) {
      this.error = 'Las contraseñas no coinciden.';
      return;
    }
    const resultado = await this.store.registrar({
      nombres: valor.nombres,
      apellidos: valor.apellidos,
      fechaNacimiento: valor.fecha_nacimiento,
      correo: valor.correo,
      telefono: valor.telefono,
      password: valor.password,
    });
    this.error = resultado.mensaje;
    this.codigoCreado = resultado.codigo;
    this.codigoSteam = resultado.codigoSteam;
  }

  volver(): void {
    this.router.navigateByUrl('/caja');
  }
}
