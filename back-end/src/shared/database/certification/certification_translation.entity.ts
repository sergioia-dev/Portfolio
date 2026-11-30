import { Column, Entity, JoinColumn, ManyToOne, PrimaryColumn } from "typeorm";
import Language from "../language/language.entity";
import Certification from "./certification.entity";

@Entity({ name: "certifications" })
export default class CertificationTranslation {
  @PrimaryColumn("uuid")
  id!: string;

  @Column({ type: "varchar", length: 150 })
  title!: string;

  @Column({ type: "varchar", length: 1000 })
  description!: string;

  @PrimaryColumn("uuid", { name: "language_id" })
  languageId!: string;

  @ManyToOne(() => Certification, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "id" })
  certification!: Certification;

  @ManyToOne(() => Language, { nullable: false, onDelete: "RESTRICT" })
  @JoinColumn({ name: "language_id" })
  language!: Language;
}
