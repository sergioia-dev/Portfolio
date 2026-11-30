import { Column, Entity, JoinColumn, ManyToOne, OneToMany, PrimaryColumn } from "typeorm";
import User from "../user/user.entity";
import CertificationTranslation from "./certification_translation.entity";

@Entity({ name: "certifications_id" })
export default class Certification {
  @PrimaryColumn("uuid")
  id!: string;

  @Column({ name: "document_url", type: "varchar", length: 2048 })
  documentUrl!: string;

  @Column({ name: "user_id", type: "uuid" })
  userId!: string;

  @ManyToOne(() => User, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user!: User;

  @OneToMany(
    () => CertificationTranslation,
    (translation) => translation.certification,
  )
  translations!: CertificationTranslation[];
}
