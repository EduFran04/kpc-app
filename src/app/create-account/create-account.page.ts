import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup } from '@angular/forms';
import { NavController } from '@ionic/angular/nav-controller';

@Component({
  selector: 'app-create-account',
  templateUrl: './create-account.page.html',
  styleUrls: ['./create-account.page.scss'],
  standalone: false,
})
export class CreateAccountPage implements OnInit {

  cuentaForm: FormGroup;

  usuario: any;
  constructor(public formBuilder: FormBuilder, private navControl: NavController) {

    this.cuentaForm = this.formBuilder.group({
      nombres: new FormControl(),
      apellidos: new FormControl(),
      fecha_nacimiento: new FormControl(),
      correo: new FormControl(),
      telefono: new FormControl(),
      password: new FormControl(),
      password_conf: new FormControl(),
    });
  }

  ngOnInit() {
  }

  login(){
    this.usuario = this.cuentaForm.value

    localStorage.setItem('usuario', JSON.stringify(this.usuario));

    this.navControl.navigateRoot('main');

  }

}
