pull:
	git checkout main && git pull origin main

commit:
	git checkout main && git add . && git commit -m "$m"

push:
	git checkout main && git push origin main

dev-start:
	make pull && npm run dev

dev-end:
	make commit m="update" && make push
