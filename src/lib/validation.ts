import { z } from "zod";

export const Email = z.string().trim().toLowerCase().email("Correo inválido").max(120);
export const Password = z.string()
  .min(10, "La clave debe tener al menos 10 caracteres").max(72, "Máximo 72 caracteres")
  .regex(/[a-z]/, "Incluye una minúscula").regex(/[A-Z]/, "Incluye una mayúscula")
  .regex(/\d/, "Incluye un número");

export const RegisterSchema = z.object({
  name: z.string().trim().min(2, "Nombre muy corto").max(80),
  email: Email,
  documentId: z.string().transform((v) => v.toUpperCase().replace(/[\s.]/g, ""))
    .pipe(z.string().regex(/^[VEJPG]-?\d{5,9}$/, "Cédula inválida (ej. V-12345678)"))
    .transform((v) => (v.includes("-") ? v : `${v[0]}-${v.slice(1)}`)),
  phone: z.string().trim().transform((v) => v.replace(/[\s()\-.]/g, ""))
    .pipe(z.string().regex(/^(\+?\d{10,15})?$/, "Teléfono inválido (ej. 0414 123 4567)")).optional(),
  password: Password,
  accept: z.literal(true, { message: "Debes aceptar los términos" }),
});

export const LoginSchema = z.object({ email: Email, password: z.string().min(1).max(72) });
