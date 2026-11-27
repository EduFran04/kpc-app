import { Component } from '@angular/core';
import { NavController } from '@ionic/angular/nav-controller';

@Component({
  selector: 'app-home',
  templateUrl: 'home.page.html',
  styleUrls: ['home.page.scss'],
  standalone: false,
})
export class HomePage {

  constructor(private navControl: NavController) {}

  login() {
    this.navControl.navigateRoot('login');
  }

  crearCuenta(){
    this.navControl.navigateRoot('create-account');
  }

}
