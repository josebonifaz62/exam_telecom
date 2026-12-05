const { body } = require('express-validator');

const loginValidator = [
  body('email')
    .trim()
    .isEmail()
    .withMessage('Ingresa un correo electrónico válido.')
    .normalizeEmail(),
  body('password')
    .isString()
    .isLength({ min: 6 })
    .withMessage('La contraseña debe tener al menos 6 caracteres.')
];

const updateProfileValidator = [
  body('full_name')
    .trim()
    .isLength({ min: 2, max: 120 })
    .withMessage('El nombre completo debe tener entre 2 y 120 caracteres.'),
  body('phone')
    .optional({ nullable: true, checkFalsy: true })
    .trim()
    .isLength({ max: 30 })
    .withMessage('El teléfono no puede superar 30 caracteres.')
];

const changePasswordValidator = [
  body('current_password')
    .isString()
    .notEmpty()
    .withMessage('La contraseña actual es obligatoria.'),
  body('new_password')
    .isString()
    .isLength({ min: 8, max: 100 })
    .withMessage('La nueva contraseña debe tener entre 8 y 100 caracteres.')
];

module.exports = {
  loginValidator,
  updateProfileValidator,
  changePasswordValidator
};
