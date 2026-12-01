import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import User from "../user/user.entity";

@Entity({ name: "portfolio_cache" })
export default class PortfolioCacheEntity {
  @PrimaryColumn({ name: "user_id", type: "uuid" })
  userId!: string;

  @PrimaryColumn({ type: "varchar", length: 30 })
  language!: string;

  @Column({ type: "jsonb" })
  payload!: unknown;

  @Column({ name: "created_at", type: "timestamptz" })
  createdAt!: Date;

  @ManyToOne(() => User, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user!: User;
}
