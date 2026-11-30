import {
  Column,
  Entity,
  JoinColumn,
  JoinTable,
  ManyToMany,
  ManyToOne,
  OneToMany,
  PrimaryColumn,
} from "typeorm";
import Tag from "../tag/tag.entity";
import User from "../user/user.entity";
import ExperienceTranslation from "./experience_translation.entity";

@Entity({ name: "experiences_id" })
export default class Experience {
  @PrimaryColumn("uuid")
  id!: string;

  @Column({ name: "website_url", type: "varchar", length: 2048, nullable: true })
  websiteUrl!: string | null;

  @Column({ name: "start_date", type: "date" })
  startDate!: string;

  @Column({ name: "end_date", type: "date", nullable: true })
  endDate!: string | null;

  @Column({ name: "image_url", type: "varchar", length: 2048, nullable: true })
  imageUrl!: string | null;

  @Column({ name: "experience_order", type: "integer", default: 0 })
  order!: number;

  @Column({ name: "user_id", type: "uuid" })
  userId!: string;

  @ManyToOne(() => User, { nullable: false, onDelete: "CASCADE" })
  @JoinColumn({ name: "user_id" })
  user!: User;

  @OneToMany(
    () => ExperienceTranslation,
    (translation) => translation.experience,
  )
  translations!: ExperienceTranslation[];

  @ManyToMany(() => Tag)
  @JoinTable({
    name: "experience_tags",
    joinColumn: { name: "experience_id", referencedColumnName: "id" },
    inverseJoinColumn: { name: "tag_id", referencedColumnName: "id" },
  })
  tags!: Tag[];
}
