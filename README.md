# RestaurantV2

Primera base de un sistema POS offline para restaurantes.

## Como probar

Abre `index.html` en el navegador. La app usa `localStorage`, asi que funciona sin internet y conserva los datos en la misma PC/navegador.

## Accesos demo

- Administrador: PIN `1234`
- Caja: PIN `2222`
- Mozo: PIN `1111`
- Cocina: PIN `3333`

## Flujo incluido

- Apertura de caja con monto inicial.
- Gestion de mesas.
- Registro de comandas por mesa.
- Cliente por nombre y tipo de pedido: salon, para llevar o delivery.
- Estado simple para pedidos delivery.
- Ticket adicional de delivery para control de reparto.
- Clientes frecuentes por nombre, sin telefono ni direccion.
- Agenda simple de reservas por cliente, mesa, fecha y hora.
- Modales propios para clave Admin, confirmaciones e ingreso de datos.
- Selector de productos en ventana de toma de pedido con busqueda, categorias y resumen.
- Operacion mas limpia: los productos se eligen al crear/tomar pedido, no como lista fija.
- Seleccion de mesa abre la ventana de comanda para tomar pedido y enviar a cocina.
- Cobro centralizado en Caja para la comanda seleccionada.
- Caja permite elegir la comanda activa que se quiere cobrar.
- Apertura y cierre de caja mediante ventanas guiadas.
- Permisos editables por rol desde Config.
- Menu permite ocultar o eliminar productos.
- Inventario permite cambio de precio con permisos de administrador.
- Notas por producto en la comanda.
- Estados de cocina: pendiente, en cocina, listo, servido, cobrado y anulado.
- Movimiento de comanda entre mesas.
- Union de cuentas entre mesas.
- Cobro parcial para separar cuenta por productos.
- Configuracion de datos del restaurante para tickets.
- Gestion de mesas por zonas.
- Usuarios con rol asignado: admin, cajero, mozo y cocina.
- Acceso de administrador protegido con PIN inicial 1234.
- Inicio de sesion por usuario con PIN y cierre de sesion.
- Bloqueo basico de vistas y acciones segun rol.
- Usuarios/personal con rol asignado y usuario activo.
- Trazabilidad de apertura/cierre, pedidos, cobros, caja e inventario por usuario.
- Reporte de ventas por usuario/mozo.
- Inventario basico con control de stock por producto.
- Productos con stock ilimitado para servicios o items que no descuentan unidades.
- Alertas de bajo stock y sin stock.
- Movimientos de inventario: ingreso, salida/merma y ajuste exacto.
- Descuento automatico de stock al cobrar pedidos.
- Reportes por hora, movimientos de caja, anulaciones, descuentos y alertas de stock.
- Menu fijo y menu del dia.
- Cobro con metodo de pago.
- Calculo automatico de vuelto en efectivo.
- Resumen diario de ventas.
- Productos mas vendidos.
- Validacion de caja con efectivo esperado.

## Siguiente paso tecnico

Cuando el flujo este validado, conviene migrar el almacenamiento a SQLite local y empaquetar la app como escritorio con Tauri para instalacion en Windows.
