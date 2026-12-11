import { User } from "./modules/auth/domain/entities/user.entity.js";

const user = User.create({
  id: '1',
  email: '  AnaGmail.com ',
  name: 'Ana',
  provider: 'google',
  providerUserId: 'g-123',
});

console.log(user.email, user.role, user.isAdmin());
// ana@gmail.com DEFAULT false