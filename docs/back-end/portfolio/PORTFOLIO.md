# Portfolio 

The portfolio module will be constitude for the capabilities that the user with the required Functionalities will have in this section we will require:

## Tags section

In this section  would be added all the tags with their respective img in case it requires one.

[Endpoints](./TAGS/TAGS_ENDPOINTS.md)
[Tables](./TAGS/TAGS_TABLES.md)


## Skills section

In this section  would be added all the tags with their respective img in case it requires one.

[Endpoints](./TAGS/TAGS_ENDPOINTS.md)
[Tables](./TAGS/TAGS_TABLES.md)

### Functionalities

* List all the tags with their respective name and svg image.
* List just one tags by id
* Create a new tag.
* Update a tag.
* Delete a tag.

## Experience section 

In this section would be added the Experience of the user

[Endpoints](./EXPERIENCES/EXPERIENCES_ENDPOINTS.md)
[Tables](./EXPERIENCES/EXPERIENCES_TABLES.md)

### Functionalities

* List all the Experiences the user have had.
* List just one Experience by id.
* Create a new Experience.
* Edit a Experience.
* Delete a Experience.

## Certification section 

In this section the user would add his certifications.

[Endpoints](./CERTIFICATIONS/CERTIFICATIONS_ENDPOINTS.md)
[Tables](./CERTIFICATIONS/CERTIFICATIONS_TABLES.md)

### Functionalities

* List all the certifications.
* List one certification by id.
* Create a new certification.
* Update a certification.
* Delete a certification.

## Projects section

In this section the user would add the project he had made.

[Endpoints](./PROJECTS/PROJECTS_ENDPOINTS.md)
[Tables](./PROJECTS/PROJECTS_TABLES.md)

### Functionalities

* List all the projects.
* List just one project by id.
* Create a new project.
* Update a project.
* Delete a project.
* Reorder the projects (the owner-defined order is also used by the public portfolio).

## Contributions section

In this section we would list the contributions of the user

[Endpoints](./CONTRIBUTIONS/CONTRIBUTIONS_ENDPOINTS.md)
[Tables](./CONTRIBUTIONS/CONTRIBUTIONS_TABLES.md)

### Functionalities

* List all the contributions
* List just one contribution by id.
* Create a new contribution.
* Update a contribution.
* Delete a contribution.


## Portfolio summary

Read-only aggregate of the public portfolio of one user, built for the portfolio page so it does not need one request per section.

[Endpoints](./SUMMARY/SUMMARY_ENDPOINTS.md)

### Functionalities

* Retrieve the user, tags, experiences, projects, contributions, certifications and the 3 most recent articles in one request.
* Sections use fixed defaults (`sort`, `limit`, filters); only `language` is accepted as a query parameter.
